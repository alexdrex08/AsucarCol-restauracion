package com.sena.meciccolombia.mediccolombia.service;

import java.time.LocalDate;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.*;
import com.sena.meciccolombia.mediccolombia.service.MarcacionService.*;

public final class MarcacionAnalitica {
    private MarcacionAnalitica() {}
    public record Comparativa(LocalDate inicio, LocalDate fin, Long presupuesto,
        long venta, Long diferencia, BigDecimal cumplimiento, BigDecimal variacion,
        BigDecimal diferenciaEquivalenteA, long unidades, BigDecimal cumplimientoUnidades,
        Long presupuestoAcumulado, long ventaAcumulada, Long diferenciaAcumulada,
        BigDecimal cumplimientoAcumulado, int diasDisponibles, Objetivo objetivo,
        BigDecimal metaSemanalPorAsesor, BigDecimal metaDiariaPorAsesor) {}
    public record Objetivo(long presupuesto,long faltante,long equivalentesA,long equivalentesB,
        BigDecimal requeridoDiario) {}
    public record Participacion(String codigo,long marcaciones,long facturas,BigDecimal relacion,
        BigDecimal participacion) {}
    public record Tendencia(LocalDate fecha,Long venta,BigDecimal meta) {}
    public record Informe(LocalDate inicio,LocalDate fin,int diasTotales,int diasRegistrados,
        int diasTranscurridos,int diasSinRegistro,int diasRestantes,
        long totalA,long totalB,BigDecimal porcentajeA,BigDecimal porcentajeB,
        BigDecimal promedioDiario,BigDecimal proyeccion,LocalDate mejorDia,Long mejorVenta,
        Objetivo meta100,Objetivo meta110,BigDecimal metaDiariaUnidades,
        BigDecimal variacionMensual,BigDecimal cumplimientoUnidades,
        List<Comparativa> semanas,List<Participacion> asesores,long escalaGrafico,
        List<Tendencia> tendencia,long escalaDiaria,int asesoresRegistrados, int diasDisponibles) {}
    public static Informe calcular(Resumen resumen, LocalDate hoy) {
        List<Semana> semanas=resumen.semanas();
        if(semanas.isEmpty()) throw new IllegalArgumentException("Periodo sin semanas.");
        LocalDate inicio=semanas.get(0).inicio(),fin=semanas.get(semanas.size()-1).fin();
        int diasTotales=semanas.size()*7, registrados=0, transcurridos=0, restantes=0;
        long a=0,b=0,venta=0,acumPres=0,acumVenta=0,escala=1;
        LocalDate mejorDia=null; Long mejorVenta=null;
        boolean acumuladoCompleto=true;
        List<Tendencia> tendencia=new ArrayList<>();
        long escalaDiaria=1;
        int diasDisponibles=0;
        int asesoresRegistrados=resumen.asesores().size();
        List<Comparativa> comparativas=new ArrayList<>();
        for(Semana s:semanas){
            long ventaSemana=0,unidadesSemana=0;
            int disponiblesSemana=0;
            for(Dia d:s.dias()){
                if(d.fecha().isAfter(hoy) || (d.fecha().equals(hoy) && d.venta()==null)) {
                    disponiblesSemana++; diasDisponibles++;
                }
                if(d.fecha().isAfter(hoy)){restantes++;continue;}
                tendencia.add(new Tendencia(d.fecha(),d.venta(),d.meta()));
                escalaDiaria=Math.max(escalaDiaria,Math.max(d.venta()==null?0:d.venta(),d.meta()==null?0:d.meta().setScale(0,RoundingMode.CEILING).longValue()));
                transcurridos++;
                if(d.venta()==null)continue;
                registrados++; a+=d.a(); b+=d.b(); venta+=d.venta();
                ventaSemana+=d.venta(); unidadesSemana+=(long)d.a()+d.b();
                if(mejorVenta==null||d.venta()>mejorVenta){mejorVenta=d.venta();mejorDia=d.fecha();}
            }
            Long p=s.presupuesto();
            acumVenta+=ventaSemana;
            if(p==null) acumuladoCompleto=false; else acumPres+=p;
            Long diferencia=p==null?null:ventaSemana-p;
            escala=Math.max(escala,Math.max(ventaSemana,p==null?0:p));
            comparativas.add(new Comparativa(s.inicio(),s.fin(),p,ventaSemana,diferencia,
                p==null?null:MarcacionCalculos.cumplimiento(ventaSemana,p),
                p==null?null:MarcacionCalculos.cumplimiento(diferencia,p),
                diferencia==null?null:MarcacionCalculos.dividir(diferencia,MarcacionCalculos.TARIFA_A),
                unidadesSemana, cumplimientoUnidades(unidadesSemana,p),
                acumuladoCompleto?acumPres:null,acumVenta,
                acumuladoCompleto?acumVenta-acumPres:null,
                acumuladoCompleto?MarcacionCalculos.cumplimiento(acumVenta,acumPres):null,
                disponiblesSemana,p==null?null:objetivo(p,ventaSemana,disponiblesSemana),
                p==null?null:MarcacionCalculos.dividir(p,MarcacionCalculos.TARIFA_A*asesoresRegistrados),
                p==null?null:MarcacionCalculos.dividir(p,MarcacionCalculos.TARIFA_A*asesoresRegistrados*7)));
        }
        // Se proyecta por días realmente registrados, incluyendo registros explícitos de cero.
        // No interpretar fechas sin registro como ventas de cero.
        BigDecimal promedio=MarcacionCalculos.dividir(venta,registrados);
        BigDecimal proyeccion=registrados==0?null:
            BigDecimal.valueOf(venta).add(BigDecimal.valueOf(venta).multiply(BigDecimal.valueOf(restantes))
                .divide(BigDecimal.valueOf(registrados),2,RoundingMode.HALF_UP));
        long presupuesto=resumen.presupuesto();
        boolean completo=resumen.completo();
        Objetivo meta100=completo?objetivo(presupuesto,venta,diasDisponibles):null;
        long presupuesto110=BigDecimal.valueOf(presupuesto).multiply(new BigDecimal("1.10"))
            .setScale(0,RoundingMode.CEILING).longValueExact();
        Objetivo meta110=completo?objetivo(presupuesto110,venta,diasDisponibles):null;
        long sumaAsesores=resumen.asesores().stream().mapToLong(Asesor::marcaciones).sum();
        List<Participacion> asesores=resumen.asesores().stream()
            .map(x->new Participacion(x.codigo(),x.marcaciones(),x.facturas(),x.relacion(),
                MarcacionCalculos.cumplimiento(x.marcaciones(),sumaAsesores)))
            .sorted(Comparator.comparingLong(Participacion::marcaciones).reversed()
                .thenComparing(Participacion::codigo)).toList();
        return new Informe(inicio,fin,diasTotales,registrados,transcurridos,transcurridos-registrados,restantes,
            a,b,MarcacionCalculos.cumplimiento(a,a+b),MarcacionCalculos.cumplimiento(b,a+b),
            promedio,proyeccion,mejorDia,mejorVenta,meta100,meta110,
            completo?MarcacionCalculos.dividir(presupuesto,MarcacionCalculos.TARIFA_A*diasTotales):null,
            completo?MarcacionCalculos.cumplimiento(venta-presupuesto,presupuesto):null,
            cumplimientoUnidades(a+b,completo?presupuesto:null),List.copyOf(comparativas),asesores,escala,List.copyOf(tendencia),escalaDiaria,asesoresRegistrados,diasDisponibles);
    }
    private static BigDecimal cumplimientoUnidades(long unidades, Long presupuesto) {
        return presupuesto==null?null:MarcacionCalculos.cumplimiento(unidades*MarcacionCalculos.TARIFA_A,presupuesto);
    }
    private static Objetivo objetivo(long meta,long venta,int restantes) {
        long faltante=MarcacionCalculos.faltante(venta,meta);
        return new Objetivo(meta,faltante,
            MarcacionCalculos.unidadesFaltantes(venta,meta,MarcacionCalculos.TARIFA_A),
            MarcacionCalculos.unidadesFaltantes(venta,meta,MarcacionCalculos.TARIFA_B),
            faltante==0?BigDecimal.ZERO:MarcacionCalculos.dividir(faltante,restantes));
    }
}
