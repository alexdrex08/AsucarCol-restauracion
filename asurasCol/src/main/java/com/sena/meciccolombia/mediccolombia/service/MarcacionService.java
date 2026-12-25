package com.sena.meciccolombia.mediccolombia.service;

import com.sena.meciccolombia.mediccolombia.dao.*;
import com.sena.meciccolombia.mediccolombia.domain.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import lombok.RequiredArgsConstructor;
import java.time.*;
import java.math.BigDecimal;
import java.util.*;

@Service
@RequiredArgsConstructor
public class MarcacionService {
    private final MarcacionDiariaDAO dias;
    private final PresupuestoMarcacionDAO presupuestos;
    private final MarcacionAsesorDAO asesores;
    private final ConfiguracionSistemaService config;

    public String tienda() {
        String valor = config.obtenerValor("TIENDA_CODIGO");
        if (valor == null || !valor.trim().matches("[0-9]{1,4}"))
            throw new IllegalArgumentException("Configura el código de tienda antes de registrar marcaciones.");
        return valor.trim();
    }
    private void validarCantidad(int n) {
        if(n<0 || n>1000000) throw new IllegalArgumentException("Cantidad fuera de rango (0 a 1.000.000).");
    }
    private void validarFecha(LocalDate fecha) {
        if(fecha.isBefore(LocalDate.of(2000,1,1)) || fecha.isAfter(LocalDate.now(ZoneId.of("America/Bogota"))))
            throw new IllegalArgumentException("La fecha de registro debe ser válida y no futura.");
    }
    @Transactional
    public void guardarDia(LocalDate fecha,int a,int b,Long usuario,Long idConfirmado,Long versionConfirmada) {
        validarFecha(fecha); validarCantidad(a); validarCantidad(b);
        String tienda=tienda();
        var existente=dias.findByTiendaAndFecha(tienda,fecha);
        verificarConfirmacion(existente.map(MarcacionDiaria::getId).orElse(null),existente.map(MarcacionDiaria::getVersion).orElse(null),idConfirmado,versionConfirmada);
        MarcacionDiaria d=existente.orElseGet(()->{
            MarcacionDiaria nuevo=new MarcacionDiaria();
            nuevo.setTienda(tienda); nuevo.setFecha(fecha);
            nuevo.setTarifaA(MarcacionCalculos.TARIFA_A); nuevo.setTarifaB(MarcacionCalculos.TARIFA_B);
            return nuevo;
        });
        d.setCantidadA(a); d.setCantidadB(b); d.setRegistradoPor(usuario); dias.save(d);
    }
    @Transactional
    public void guardarPresupuesto(LocalDate inicio,long valor,Long usuario,Long idConfirmado,Long versionConfirmada,boolean confirmado) {
        if(inicio.getDayOfWeek()!=DayOfWeek.SUNDAY || inicio.getYear()<2000 || inicio.getYear()>2100)
            throw new IllegalArgumentException("La semana debe empezar en domingo.");
        if(valor<0 || valor>1000000000000L) throw new IllegalArgumentException("Presupuesto fuera de rango.");
        String tienda=tienda();
        if(!confirmado) throw new IllegalArgumentException("Confirma el presupuesto antes de guardarlo.");
        var existente=presupuestos.findByTiendaAndInicioSemana(tienda,inicio);
        verificarConfirmacion(existente.map(PresupuestoMarcacion::getId).orElse(null),existente.map(PresupuestoMarcacion::getVersion).orElse(null),idConfirmado,versionConfirmada);
        PresupuestoMarcacion p=existente.orElseGet(()->{
            PresupuestoMarcacion nuevo=new PresupuestoMarcacion();
            nuevo.setTienda(tienda); nuevo.setInicioSemana(inicio); return nuevo;
        });
        p.setValor(valor); p.setActualizadoPor(usuario); presupuestos.save(p);
    }
    @Transactional
    public void guardarAsesor(LocalDate fecha,String codigo,int marcaciones,int facturas,Long usuario,Long idConfirmado,Long versionConfirmada) {
        validarFecha(fecha); validarCantidad(marcaciones); validarCantidad(facturas);
        codigo=codigo.trim().toUpperCase(Locale.ROOT);
        if(!codigo.matches("[A-Z0-9_-]{1,30}")) throw new IllegalArgumentException("Código de asesor no válido.");
        String tienda=tienda();
        final String clave=codigo;
        var existente=asesores.findByTiendaAndFechaAndCodigoAsesor(tienda,fecha,clave);
        verificarConfirmacion(existente.map(MarcacionAsesor::getId).orElse(null),existente.map(MarcacionAsesor::getVersion).orElse(null),idConfirmado,versionConfirmada);
        MarcacionAsesor a=existente.orElseGet(()->{
            MarcacionAsesor nuevo=new MarcacionAsesor(); nuevo.setTienda(tienda); nuevo.setFecha(fecha);
            nuevo.setCodigoAsesor(clave); return nuevo;
        });
        a.setMarcaciones(marcaciones); a.setFacturas(facturas); a.setRegistradoPor(usuario); asesores.save(a);
    }
    public static void verificarConfirmacion(Long id,Long version,Long idConfirmado,Long versionConfirmada) {
        if(!Objects.equals(id,idConfirmado) || !Objects.equals(version,versionConfirmada))
            throw new IllegalArgumentException("El registro existe o cambió. Revisa los datos y confirma de nuevo.");
    }
    public record Confirmacion(Long id,Long version,String detalle) {}
    @Transactional(readOnly=true)
    public Confirmacion confirmacion(String tipo,LocalDate fecha,String codigo) {
        String tienda=tienda();
        return switch(tipo) {
            case "dia" -> dias.findByTiendaAndFecha(tienda,fecha)
                .map(d->new Confirmacion(d.getId(),d.getVersion(),"Registro actual: "+d.getCantidadA()+" tipo A y "+d.getCantidadB()+" tipo B.")).orElse(new Confirmacion(null,null,""));
            case "presupuesto" -> presupuestos.findByTiendaAndInicioSemana(tienda,fecha)
                .map(p->new Confirmacion(p.getId(),p.getVersion(),"Presupuesto actual: "+new MarcacionFormato().cop(p.getValor())+".")).orElse(new Confirmacion(null,null,""));
            case "asesor" -> asesores.findByTiendaAndFechaAndCodigoAsesor(tienda,fecha,codigo.trim().toUpperCase(Locale.ROOT))
                .map(a->new Confirmacion(a.getId(),a.getVersion(),"Registro actual: "+a.getMarcaciones()+" marcaciones y "+a.getFacturas()+" facturas.")).orElse(new Confirmacion(null,null,""));
            default -> throw new IllegalArgumentException("Acción no válida.");
        };
    }
    /** A complete read uses one server-resolved store, including both comparison windows. */
    @Transactional(readOnly=true)
    public AzoeMarkingRead.Report lecturaAzoe(AzoeMarkingRead.Prepared prepared){
        Objects.requireNonNull(prepared);
        String scope=tienda();
        var first=lecturaAzoeVentana(scope,prepared.request().query(),prepared.first());
        var second=prepared.second()==null?null:lecturaAzoeVentana(scope,prepared.request().query(),prepared.second());
        return new AzoeMarkingRead.Report(scope,first,second);
    }
    private AzoeMarkingRead.Summary lecturaAzoeVentana(String scope,AzoeQueryContract.Query query,AzoeMarkingRead.Window window){
        var actual=window.actual();var target=window.target();
        List<AzoeMarkingRead.Day> rows=actual==null||actual.days()==0?List.of():
            dias.findByTiendaAndFechaBetweenOrderByFechaAsc(scope,actual.from(),actual.untilExclusive().minusDays(1)).stream()
                .map(d->new AzoeMarkingRead.Day(d.getFecha(),d.getCantidadA(),d.getCantidadB(),d.getTarifaA(),d.getTarifaB())).toList();
        List<AzoeMarkingRead.Budget> metas=target==null?List.of():
            presupuestos.findByTiendaAndInicioSemanaBetweenOrderByInicioSemanaAsc(scope,target.from(),target.untilExclusive().minusDays(1)).stream()
                .map(d->new AzoeMarkingRead.Budget(d.getInicioSemana(),d.getValor())).toList();
        return AzoeMarkingRead.summarize(query,window,rows,metas);
    }
    public record AsesorDia(LocalDate fecha,String codigo,int marcaciones,int facturas) {}
    @Transactional(readOnly=true)
    public List<AsesorDia> asesoresRango(LocalDate desde,LocalDate hasta) {
        return asesores.findByTiendaAndFechaBetweenOrderByFechaAscCodigoAsesorAsc(tienda(),desde,hasta).stream()
            .map(a->new AsesorDia(a.getFecha(),a.getCodigoAsesor(),a.getMarcaciones(),a.getFacturas())).toList();
    }
    public record Dia(LocalDate fecha, Integer a,Integer b,Long venta,BigDecimal meta,BigDecimal cumplimiento) {}
    public record Semana(LocalDate inicio,LocalDate fin,Long presupuesto,long venta,long unidades,
                         Long diferencia,BigDecimal cumplimiento,BigDecimal metaDiaria,BigDecimal metaUnidades,
                         List<Dia> dias) {}
    public record Asesor(String codigo,long marcaciones,long facturas,BigDecimal relacion) {}
    public record Resumen(List<Semana> semanas,long presupuesto,long venta,long unidades,boolean completo,
                          Long diferencia,BigDecimal cumplimiento,Long faltanteA,List<Asesor> asesores) {}
    @Transactional(readOnly=true)
    public Resumen resumen(YearMonth mes) {
        String tienda=tienda(); List<LocalDate> inicios=MarcacionCalculos.semanas(mes);
        LocalDate desde=inicios.get(0), hasta=inicios.get(inicios.size()-1).plusDays(6);
        Map<LocalDate,MarcacionDiaria> registros=new HashMap<>();
        dias.findByTiendaAndFechaBetweenOrderByFechaAsc(tienda,desde,hasta).forEach(d->registros.put(d.getFecha(),d));
        Map<LocalDate,Long> metas=new HashMap<>();
        presupuestos.findByTiendaAndInicioSemanaBetweenOrderByInicioSemanaAsc(tienda,desde,hasta)
            .forEach(p->metas.put(p.getInicioSemana(),p.getValor()));
        List<Semana> semanas=new ArrayList<>();
        long total=0, presupuesto=0, unidades=0;
        for(LocalDate inicio:inicios) {
            Long meta=metas.get(inicio);
            long venta=0, cantidad=0;
            List<Dia> detalle=new ArrayList<>();
            for(int i=0;i<7;i++) {
                LocalDate fecha=inicio.plusDays(i); MarcacionDiaria d=registros.get(fecha);
                Long v=d==null?null:d.getVenta();
                if(d!=null){venta+=v;cantidad+=d.getUnidades();}
                BigDecimal cumplimientoDia=(v==null||meta==null||meta==0)?null:
                    java.math.BigDecimal.valueOf(v).multiply(java.math.BigDecimal.valueOf(700))
                    .divide(java.math.BigDecimal.valueOf(meta),2,java.math.RoundingMode.HALF_UP);
                detalle.add(new Dia(fecha,d==null?null:d.getCantidadA(),d==null?null:d.getCantidadB(),v,
                        meta==null?null:MarcacionCalculos.dividir(meta,7),cumplimientoDia));
            }
            semanas.add(new Semana(inicio,inicio.plusDays(6),meta,venta,cantidad,meta==null?null:venta-meta,
                meta==null?null:MarcacionCalculos.cumplimiento(venta,meta),
                meta==null?null:MarcacionCalculos.dividir(meta,7),
                meta==null?null:MarcacionCalculos.dividir(meta,MarcacionCalculos.TARIFA_A),List.copyOf(detalle)));
            total+=venta;unidades+=cantidad;if(meta!=null)presupuesto+=meta;
        }
        Map<String,long[]> acumulado=new TreeMap<>();
        asesores.findByTiendaAndFechaBetweenOrderByFechaAscCodigoAsesorAsc(tienda,desde,hasta).forEach(a->{
            long[] par=acumulado.computeIfAbsent(a.getCodigoAsesor(),k->new long[2]);
            par[0]+=a.getMarcaciones();par[1]+=a.getFacturas();
        });
        List<Asesor> ranking=acumulado.entrySet().stream().map(e->new Asesor(e.getKey(),e.getValue()[0],e.getValue()[1],
            MarcacionCalculos.cumplimiento(e.getValue()[0],e.getValue()[1]))).toList();
        boolean completo=metas.size()==inicios.size();
        return new Resumen(List.copyOf(semanas),presupuesto,total,unidades,completo,
            completo?total-presupuesto:null,completo?MarcacionCalculos.cumplimiento(total,presupuesto):null,
            completo?MarcacionCalculos.unidadesFaltantes(total,presupuesto,MarcacionCalculos.TARIFA_A):null,ranking);
    }
}
