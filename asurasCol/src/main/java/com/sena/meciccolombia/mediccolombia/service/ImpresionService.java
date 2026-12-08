package com.sena.meciccolombia.mediccolombia.service;
import java.io.*;
import java.time.*;
import java.util.*;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.ss.util.CellRangeAddress;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.data.domain.*;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import lombok.RequiredArgsConstructor;
import com.sena.meciccolombia.mediccolombia.dao.*;
import com.sena.meciccolombia.mediccolombia.domain.*;
@Service @RequiredArgsConstructor
public class ImpresionService {
    private final RestauracionDAO rest;
    private final ClienteDAO clientes;
    private final EstadoRestauracionDAO estados;
    private final MarcacionDiariaDAO dias;
    private final MarcacionService marcaciones;
    public static final int MAX=5000;
    public record Columna(String id,String nombre){}
    public static List<Columna> columnas(String modulo){
        return switch(modulo){
            case "restauraciones" -> List.of(new Columna("spv","SPV"),new Columna("producto","Tipo de producto"),new Columna("cliente","Nombre del cliente"),new Columna("creacion","Fecha de creación"),new Columna("estado","Estado actual"),new Columna("llegada","Última llegada a tienda"),new Columna("entrega","Fecha de entrega"),new Columna("devolucion","Fecha de devolución"),new Columna("guia","Última guía"),new Columna("responsable","Registrado por"),new Columna("observacion","Observación inicial"),new Columna("verificacion","Verificación física"));
            case "marcaciones" -> List.of(new Columna("fecha","Fecha"),new Columna("a","Tipo A"),new Columna("b","Tipo B"),new Columna("total","Total de servicios"),new Columna("venta","Venta COP"),new Columna("tarifaA","Tarifa A COP"),new Columna("tarifaB","Tarifa B COP"));
            case "clientes" -> List.of(new Columna("cliente","Nombre del cliente"),new Columna("activo","Estado"),new Columna("telefono","Tiene teléfono"),new Columna("correo","Tiene correo"));
            default -> throw new IllegalArgumentException("Módulo no compatible.");
        };
    }
    public static List<String> validarColumnas(String modulo,List<String> cols){
        if(cols==null||cols.isEmpty())throw new IllegalArgumentException("Selecciona al menos una columna.");
        var validas=columnas(modulo).stream().map(Columna::id).toList();
        if(!validas.containsAll(cols))throw new IllegalArgumentException("Columna no permitida.");
        return List.copyOf(new LinkedHashSet<>(cols));
    }
    @Transactional(readOnly=true)
    public byte[] generar(String modulo,List<String> columnas,Long estado,boolean fisico,String spv,LocalDate desde,LocalDate hasta)throws IOException{
        var cols=validarColumnas(modulo,columnas);
        if((desde!=null&&(desde.getYear()<2000||desde.getYear()>2100))||(hasta!=null&&(hasta.getYear()<2000||hasta.getYear()>2100)))throw new IllegalArgumentException("Fecha fuera del rango permitido.");
        if(desde!=null&&hasta!=null&&desde.isAfter(hasta))throw new IllegalArgumentException("Rango de fechas inválido.");
        List<List<Object>> filas=new ArrayList<>();
        if("restauraciones".equals(modulo)){
            if(estado!=null&&!estados.existsById(estado))throw new IllegalArgumentException("Estado no encontrado.");
            if(fisico&&estado!=null)throw new IllegalArgumentException("Elige un estado exacto o inventario físico, no ambos.");
            Set<String> codigos=new LinkedHashSet<>();
            if(spv!=null&&!spv.isBlank()){
                for(String x:spv.trim().split("[,;\\s]+")){
                    if(!x.matches("[0-9]{4,13}"))throw new IllegalArgumentException("SPV inválido.");
                    codigos.add(x);
                }
                if(codigos.size()>100)throw new IllegalArgumentException("Máximo 100 SPV explícitos.");
            }
            Set<Long> ids=new LinkedHashSet<>();
            for(String x:codigos){
                var hits=x.length()==4?rest.findByNumeroSpvEndingWithOrderByIdAsc(x):rest.findByNumeroSpv(x).stream().toList();
                if(hits.size()!=1)throw new IllegalArgumentException("Un SPV no existe o es ambiguo; usa el código completo.");
                ids.add(hits.get(0).getId());
            }
            Specification<Restauracion> spec=(root,q,cb)->{
                var p=new ArrayList<jakarta.persistence.criteria.Predicate>();
                if(estado!=null)p.add(cb.equal(root.get("estadoActual").get("id"),estado));
                if(fisico)p.add(root.get("estadoActual").get("nombre").in("Tienda","Validación"));
                if(!ids.isEmpty())p.add(root.get("id").in(ids));
                if(desde!=null)p.add(cb.greaterThanOrEqualTo(root.<LocalDateTime>get("fechaCreacion"),desde.atStartOfDay()));
                if(hasta!=null)p.add(cb.lessThan(root.<LocalDateTime>get("fechaCreacion"),hasta.plusDays(1).atStartOfDay()));
                return cb.and(p.toArray(jakarta.persistence.criteria.Predicate[]::new));
            };
            var page=rest.findAll(spec,PageRequest.of(0,MAX,Sort.by("numeroSpv")));
            if(page.getTotalElements()>MAX)throw new IllegalArgumentException("Hay más de 5000 filas; acota los filtros.");
            if(!ids.isEmpty()&&page.getNumberOfElements()!=ids.size())throw new IllegalArgumentException("Algún SPV no cumple los filtros; revisa la selección.");
            for(var x:page.getContent()){
                var fila=new ArrayList<Object>();
                for(String c:cols)fila.add(switch(c){
                    case "spv"->x.getNumeroSpv();
                    case "producto"->x.getTipoRestauracion().getDescripcion();
                    case "cliente"->x.getCliente().getNombreCliente();
                    case "creacion"->x.getFechaCreacion();
                    case "estado"->x.getEstadoActual().getNombre();
                    case "llegada"->x.getFechaLlegadaTienda();
                    case "entrega"->x.getFechaEntrega();
                    case "devolucion"->x.getFechaDevolucion();
                    case "guia"->x.getGuias()==null?"":x.getGuias().stream().max(Comparator.comparing(RestauracionGuia::getFechaAsignacion)).map(g->g.getGuia().getNumeroGuia()).orElse("");
                    case "responsable"->x.getUsuarioRegistra().getNombre();
                    case "observacion"->x.getObservaciones();
                    default->"";
                });
                filas.add(fila);
            }
        }else if("marcaciones".equals(modulo)){
            if(estado!=null||fisico||spv!=null&&!spv.isBlank())throw new IllegalArgumentException("Filtros no aplicables a marcaciones.");
            var rango=new MarcacionReporte.Rango(desde,hasta);
            for(var x:dias.findByTiendaAndFechaBetweenOrderByFechaAsc(marcaciones.tienda(),rango.desde(),rango.hasta())){
                var fila=new ArrayList<Object>();for(String c:cols)fila.add(switch(c){
                    case "fecha"->x.getFecha();case "a"->x.getCantidadA();case "b"->x.getCantidadB();
                    case "total"->x.getUnidades();case "venta"->x.getVenta();case "tarifaA"->x.getTarifaA();case "tarifaB"->x.getTarifaB();default->"";
                });filas.add(fila);
            }
        }else{
            if(estado!=null||fisico||spv!=null&&!spv.isBlank()||desde!=null||hasta!=null)throw new IllegalArgumentException("Filtros no aplicables a clientes.");
            var page=clientes.findByActivoTrue(PageRequest.of(0,MAX,Sort.by("nombreCliente","id")));
            if(page.getTotalElements()>MAX)throw new IllegalArgumentException("Más de 5000 clientes; solicita un reporte acotado.");
            for(var x:page.getContent()){
                var fila=new ArrayList<Object>();for(String c:cols)fila.add(switch(c){
                    case "cliente"->x.getNombreCliente();case "activo"->"Activo";
                    case "telefono"->x.getTelefonos()!=null&&x.getTelefonos().stream().anyMatch(t->t.getNumero()!=null&&!t.getNumero().isBlank())?"Sí":"No";
                    case "correo"->x.getCorreos()!=null&&x.getCorreos().stream().anyMatch(t->t.getCorreoElectronico()!=null&&!t.getCorreoElectronico().isBlank())?"Sí":"No";default->"";
                });filas.add(fila);
            }
        }
        return libro(modulo,cols,filas);
    }
    public static byte[] libro(String modulo,List<String> cols,List<List<Object>> filas)throws IOException{
        cols=validarColumnas(modulo,cols);
        try(var wb=new XSSFWorkbook();var out=new ByteArrayOutputStream()){
            Sheet sh=wb.createSheet(modulo);var font=wb.createFont();font.setBold(true);
            var h=wb.createCellStyle();h.setFont(font);h.setFillForegroundColor(IndexedColors.GREY_25_PERCENT.getIndex());h.setFillPattern(FillPatternType.SOLID_FOREGROUND);h.setWrapText(true);
            var body=wb.createCellStyle();body.setWrapText(true);body.setVerticalAlignment(VerticalAlignment.TOP);body.setBorderBottom(BorderStyle.THIN);
            var fecha=wb.createCellStyle();fecha.cloneStyleFrom(body);fecha.setDataFormat(wb.createDataFormat().getFormat("dd/mm/yyyy hh:mm"));
            var dia=wb.createCellStyle();dia.cloneStyleFrom(body);dia.setDataFormat(wb.createDataFormat().getFormat("dd/mm/yyyy"));
            var dinero=wb.createCellStyle();dinero.cloneStyleFrom(body);dinero.setDataFormat(wb.createDataFormat().getFormat("#,##0"));
            
            var names=new LinkedHashMap<String,String>();columnas(modulo).forEach(c->names.put(c.id(),c.nombre()));
            Row header=sh.createRow(0);header.setHeightInPoints(32);
            for(int i=0;i<cols.size();i++){var c=header.createCell(i);c.setCellValue(names.get(cols.get(i)));c.setCellStyle(h);sh.setColumnWidth(i,256*(cols.get(i).equals("observacion")?42:cols.get(i).equals("cliente")?28:23));}
            int r=1;for(var fila:filas){Row row=sh.createRow(r++);row.setHeightInPoints(36);for(int i=0;i<cols.size();i++){Cell c=row.createCell(i);Object v=fila.get(i);c.setCellStyle(body);if(v instanceof LocalDateTime d){c.setCellValue(d);c.setCellStyle(fecha);}else if(v instanceof LocalDate d){c.setCellValue(d.atStartOfDay());c.setCellStyle(dia);}else if(v instanceof Number num){c.setCellValue(num.doubleValue());c.setCellStyle(dinero);}else if(v!=null){String s=v.toString();c.setCellValue(s.length()>32767?s.substring(0,32767):s);}}}
            sh.createFreezePane(0,1);sh.setAutoFilter(new CellRangeAddress(0,Math.max(0,r-1),0,cols.size()-1));sh.setRepeatingRows(new CellRangeAddress(0,0,-1,-1));
            sh.setFitToPage(true);sh.setAutobreaks(true);sh.setPrintGridlines(false);var ps=sh.getPrintSetup();ps.setLandscape(cols.size()>3);ps.setPaperSize(PrintSetup.A4_PAPERSIZE);ps.setFitWidth((short)1);ps.setFitHeight((short)0);
            sh.getFooter().setLeft("Asuras Col · "+LocalDate.now(ZoneId.of("America/Bogota")));sh.getFooter().setRight("Página &P de &N");
            wb.setPrintArea(0,0,cols.size()-1,0,Math.max(0,r-1));wb.write(out);return out.toByteArray();
        }
    }
}