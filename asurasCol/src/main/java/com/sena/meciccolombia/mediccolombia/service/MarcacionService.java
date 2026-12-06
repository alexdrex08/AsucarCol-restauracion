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
    public void guardarDia(LocalDate fecha,int a,int b,Long usuario) {
        validarFecha(fecha); validarCantidad(a); validarCantidad(b);
        String tienda=tienda();
        MarcacionDiaria d=dias.findByTiendaAndFecha(tienda,fecha).orElseGet(()->{
            MarcacionDiaria nuevo=new MarcacionDiaria();
            nuevo.setTienda(tienda); nuevo.setFecha(fecha);
            nuevo.setTarifaA(MarcacionCalculos.TARIFA_A); nuevo.setTarifaB(MarcacionCalculos.TARIFA_B);
            return nuevo;
        });
        d.setCantidadA(a); d.setCantidadB(b); d.setRegistradoPor(usuario); dias.save(d);
    }
    @Transactional
    public void guardarPresupuesto(LocalDate inicio,long valor,Long usuario) {
        if(inicio.getDayOfWeek()!=DayOfWeek.SUNDAY || inicio.getYear()<2000 || inicio.getYear()>2100)
            throw new IllegalArgumentException("La semana debe empezar en domingo.");
        if(valor<0 || valor>1000000000000L) throw new IllegalArgumentException("Presupuesto fuera de rango.");
        String tienda=tienda();
        PresupuestoMarcacion p=presupuestos.findByTiendaAndInicioSemana(tienda,inicio).orElseGet(()->{
            PresupuestoMarcacion nuevo=new PresupuestoMarcacion();
            nuevo.setTienda(tienda); nuevo.setInicioSemana(inicio); return nuevo;
        });
        p.setValor(valor); p.setActualizadoPor(usuario); presupuestos.save(p);
    }
    @Transactional
    public void guardarAsesor(LocalDate fecha,String codigo,int marcaciones,int facturas,Long usuario) {
        validarFecha(fecha); validarCantidad(marcaciones); validarCantidad(facturas);
        codigo=codigo.trim().toUpperCase(Locale.ROOT);
        if(!codigo.matches("[A-Z0-9_-]{1,30}")) throw new IllegalArgumentException("Código de asesor no válido.");
        String tienda=tienda();
        final String clave=codigo;
        MarcacionAsesor a=asesores.findByTiendaAndFechaAndCodigoAsesor(tienda,fecha,clave).orElseGet(()->{
            MarcacionAsesor nuevo=new MarcacionAsesor(); nuevo.setTienda(tienda); nuevo.setFecha(fecha);
            nuevo.setCodigoAsesor(clave); return nuevo;
        });
        a.setMarcaciones(marcaciones); a.setFacturas(facturas); a.setRegistradoPor(usuario); asesores.save(a);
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
