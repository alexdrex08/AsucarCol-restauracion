package com.sena.meciccolombia.mediccolombia.service;

import java.math.*;
import java.time.*;
import java.time.temporal.ChronoUnit;
import java.util.*;
import com.sena.meciccolombia.mediccolombia.service.MarcacionService.*;

/** Reporte inmutable: los tres formatos consumen exactamente las mismas tablas. */
public final class MarcacionReporte {
    private MarcacionReporte() {}
    public record Rango(LocalDate desde,LocalDate hasta) {
        public Rango {
            if(desde==null||hasta==null||desde.isAfter(hasta)
                ||ChronoUnit.DAYS.between(desde,hasta)>370
                ||desde.isBefore(LocalDate.of(1999,12,26))||hasta.isAfter(LocalDate.of(2101,1,6)))
                throw new IllegalArgumentException("El rango debe ser válido y no superar 371 días.");
        }
        public boolean incluye(LocalDate d){return !d.isBefore(desde)&&!d.isAfter(hasta);}
    }
    public static Rango rango(String tipo,LocalDate fecha,YearMonth mes,Integer anio,LocalDate desde,LocalDate hasta) {
        return switch(tipo) {
            case "dia" -> new Rango(fecha,fecha);
            case "semana" -> { if(fecha==null)throw new IllegalArgumentException("Selecciona una fecha.");
                LocalDate inicio=MarcacionCalculos.inicioSemana(fecha);yield new Rango(inicio,inicio.plusDays(6)); }
            case "mes" -> { if(mes==null)throw new IllegalArgumentException("Selecciona un mes.");yield mes(mes); }
            case "anio" -> { if(anio==null||anio<2000||anio>2100)throw new IllegalArgumentException("Selecciona un año válido.");
                yield new Rango(mes(YearMonth.of(anio,1)).desde(),mes(YearMonth.of(anio,12)).hasta()); }
            case "rango" -> new Rango(desde,hasta);
            default -> throw new IllegalArgumentException("Periodo no válido.");
        };
    }
    public static Rango mes(YearMonth mes) {
        if(mes.getYear()<2000||mes.getYear()>2100)throw new IllegalArgumentException("Mes fuera de rango.");
        var semanas=MarcacionCalculos.semanas(mes);
        return new Rango(semanas.get(0),semanas.get(semanas.size()-1).plusDays(6));
    }
    public enum Tipo { TEXTO, ENTERO, COP, PORCENTAJE, DECIMAL }
    public record Columna(String nombre,Tipo tipo){}
    public record Tabla(String nombre,List<Columna> columnas,List<List<Object>> filas){}
    public record Documento(String tienda,Rango rango,LocalDate generado,List<Tabla> tablas){}
    static Columna c(String n,Tipo t){return new Columna(n,t);}
    static List<Object> fila(Object... valores){return Arrays.asList(valores);}
    static BigDecimal pesos(long n){return BigDecimal.valueOf(n);}
    static BigDecimal porcentaje(long venta,BigDecimal meta){
        return meta==null||meta.signum()==0?null:pesos(venta).multiply(pesos(100)).divide(meta,2,RoundingMode.HALF_UP);
    }
    // Reparte las fracciones de centavo de manera acumulativa: siete días suman exactamente la semana.
    public static BigDecimal cuota(Long semanal,int desde,int hasta) {
        if(semanal==null)return null;
        return pesos(semanal).multiply(pesos(hasta+1)).divide(pesos(7),2,RoundingMode.HALF_UP)
            .subtract(pesos(semanal).multiply(pesos(desde)).divide(pesos(7),2,RoundingMode.HALF_UP));
    }
    private static class Totales {
        long a,b,venta;int registrados,dias,pendientes;BigDecimal meta=BigDecimal.ZERO;
        void agregar(Dia d,BigDecimal cuota) {
            dias++;if(cuota==null)pendientes++;else meta=meta.add(cuota);
            if(d.venta()!=null){registrados++;a+=d.a();b+=d.b();venta+=d.venta();}
        }
        BigDecimal presupuesto(){return pendientes==0?meta:null;}
        BigDecimal diferencia(){return presupuesto()==null?null:pesos(venta).subtract(meta);}
        BigDecimal cumplimiento(){return porcentaje(venta,presupuesto());}
        List<Object> filaPeriodo(String desde,String hasta){return fila(desde,hasta,registrados,a,b,venta,presupuesto(),diferencia(),cumplimiento());}
    }
    public static Documento construir(String tienda,Rango rango,LocalDate hoy,List<Resumen> meses,List<AsesorDia> asesores){
        var diario=new ArrayList<List<Object>>();var semanal=new ArrayList<List<Object>>();var mensual=new ArrayList<List<Object>>();
        var total=new Totales();var mensualMap=new LinkedHashMap<YearMonth,Totales>();
        var procesadas=new HashSet<LocalDate>();
        int futuros=0,disponibles=0,sinRegistro=0;Long mejorVenta=null;LocalDate mejorDia=null;
        for(Resumen m:meses)for(Semana s:m.semanas()){
            if(!procesadas.add(s.inicio()))continue;
            var sem=new Totales();
            LocalDate primero=null,ultimo=null;
            for(Dia d:s.dias()){
                if(!rango.incluye(d.fecha()))continue;
                if(primero==null)primero=d.fecha();ultimo=d.fecha();
                int i=(int)ChronoUnit.DAYS.between(s.inicio(),d.fecha());
                BigDecimal meta=cuota(s.presupuesto(),i,i);
                sem.agregar(d,meta);total.agregar(d,meta);
                mensualMap.computeIfAbsent(MarcacionCalculos.periodo(d.fecha()),k->new Totales()).agregar(d,meta);
                String estado=d.venta()!=null?"Registrado":d.fecha().isAfter(hoy)?"Futuro":"Sin registro";
                if(d.fecha().isAfter(hoy)){futuros++;disponibles++;}
                else if(d.venta()==null){sinRegistro++;if(d.fecha().equals(hoy))disponibles++;}
                else if(mejorVenta==null||d.venta()>mejorVenta){mejorVenta=d.venta();mejorDia=d.fecha();}
                diario.add(fila(d.fecha().toString(),estado,d.a(),d.b(),d.venta(),meta,
                    d.venta()==null||meta==null?null:pesos(d.venta()).subtract(meta),porcentaje(d.venta()==null?0:d.venta(),d.venta()==null?null:meta)));
            }
            if(primero!=null)semanal.add(sem.filaPeriodo(primero.toString(),ultimo.toString()));
        }
        for(var e:mensualMap.entrySet()){
            Rango mr=mes(e.getKey());
            var desde=mr.desde().isBefore(rango.desde())?rango.desde():mr.desde();
            var hasta=mr.hasta().isAfter(rango.hasta())?rango.hasta():mr.hasta();
            mensual.add(e.getValue().filaPeriodo(desde.toString(),hasta.toString()));
        }
        if(total.dias!=ChronoUnit.DAYS.between(rango.desde(),rango.hasta())+1)
            throw new IllegalArgumentException("El periodo no contiene todos los días solicitados.");
        var resumen=new ArrayList<List<Object>>();
        resumen.add(fila("Tienda",tienda));resumen.add(fila("Desde",rango.desde().toString()));resumen.add(fila("Hasta",rango.hasta().toString()));
        resumen.add(fila("Días del rango",total.dias));resumen.add(fila("Días registrados",total.registrados));
        resumen.add(fila("Tipo A",total.a));resumen.add(fila("Tipo B",total.b));resumen.add(fila("Unidades",total.a+total.b));
        resumen.add(fila("Venta COP",total.venta));resumen.add(fila("Presupuesto conocido COP",total.meta));
        resumen.add(fila("Días sin presupuesto",total.pendientes));resumen.add(fila("Presupuesto total COP",total.presupuesto()));
        resumen.add(fila("Diferencia COP",total.diferencia()));resumen.add(fila("Cumplimiento %",total.cumplimiento()));
        BigDecimal meta110=total.presupuesto()==null?null:total.meta.multiply(new BigDecimal("1.10")).setScale(0,RoundingMode.CEILING);
        resumen.add(fila("Objetivo 110% COP",meta110));
        resumen.add(fila("Faltante 100% COP",total.presupuesto()==null?null:total.meta.subtract(pesos(total.venta)).max(BigDecimal.ZERO)));
        resumen.add(fila("Faltante 110% COP",meta110==null?null:meta110.subtract(pesos(total.venta)).max(BigDecimal.ZERO)));
        resumen.add(fila("Días futuros",futuros));resumen.add(fila("Días transcurridos sin registro",sinRegistro));
        resumen.add(fila("Días disponibles",disponibles));
        resumen.add(fila("Promedio por día registrado COP",MarcacionCalculos.dividir(total.venta,total.registrados)));
        resumen.add(fila("Proyección al cierre COP",total.registrados==0?null:pesos(total.venta).add(pesos(total.venta).multiply(pesos(futuros)).divide(pesos(total.registrados),2,RoundingMode.HALF_UP))));
        resumen.add(fila("Mejor día",mejorDia==null?null:mejorDia.toString()));resumen.add(fila("Venta del mejor día COP",mejorVenta));
        resumen.add(fila("Participación tipo A %",MarcacionCalculos.cumplimiento(total.a,total.a+total.b)));
        resumen.add(fila("Participación tipo B %",MarcacionCalculos.cumplimiento(total.b,total.a+total.b)));
        resumen.add(fila("Variación %",total.presupuesto()==null||total.meta.signum()==0?null:total.diferencia().multiply(pesos(100)).divide(total.meta,2,RoundingMode.HALF_UP)));
        resumen.add(fila("Cumplimiento unidades %",porcentaje((total.a+total.b)*MarcacionCalculos.TARIFA_A,total.presupuesto())));
        resumen.add(fila("Meta equivalente A",total.presupuesto()==null?null:total.meta.divide(pesos(MarcacionCalculos.TARIFA_A),2,RoundingMode.HALF_UP)));
        for(int objetivo:new int[]{100,110}){
            BigDecimal meta=objetivo==100?total.presupuesto():meta110;
            BigDecimal faltante=meta==null?null:meta.subtract(pesos(total.venta)).max(BigDecimal.ZERO);
            resumen.add(fila("Alternativa A para "+objetivo+"%",faltante==null?null:faltante.divide(pesos(MarcacionCalculos.TARIFA_A),0,RoundingMode.CEILING).longValue()));
            resumen.add(fila("Alternativa B para "+objetivo+"%",faltante==null?null:faltante.divide(pesos(MarcacionCalculos.TARIFA_B),0,RoundingMode.CEILING).longValue()));
            resumen.add(fila("Ritmo diario "+objetivo+"% COP",faltante==null?null:faltante.signum()==0?BigDecimal.ZERO:disponibles==0?null:faltante.divide(pesos(disponibles),2,RoundingMode.HALF_UP)));
        }
        var detalleAsesor=new ArrayList<List<Object>>();var porAsesor=new TreeMap<String,long[]>();
        for(AsesorDia a:asesores)if(rango.incluye(a.fecha())){
            detalleAsesor.add(fila(a.fecha().toString(),a.codigo(),a.marcaciones(),a.facturas(),MarcacionCalculos.cumplimiento(a.marcaciones(),a.facturas())));
            long[] par=porAsesor.computeIfAbsent(a.codigo(),k->new long[2]);par[0]+=a.marcaciones();par[1]+=a.facturas();
        }
        long suma=porAsesor.values().stream().mapToLong(v->v[0]).sum();
        var participacion=new ArrayList<List<Object>>();
        for(var e:porAsesor.entrySet()){long[] v=e.getValue();participacion.add(fila(e.getKey(),v[0],v[1],
            MarcacionCalculos.cumplimiento(v[0],v[1]),MarcacionCalculos.cumplimiento(v[0],suma)));}
        List<Columna> periodos=List.of(c("Desde",Tipo.TEXTO),c("Hasta",Tipo.TEXTO),c("Días registrados",Tipo.ENTERO),c("A",Tipo.ENTERO),c("B",Tipo.ENTERO),c("Venta COP",Tipo.COP),c("Presupuesto COP",Tipo.COP),c("Diferencia COP",Tipo.COP),c("Cumplimiento %",Tipo.PORCENTAJE));
        List<Tabla> tablas=List.of(
            new Tabla("Resumen",List.of(c("Indicador",Tipo.TEXTO),c("Valor",Tipo.TEXTO)),resumen),
            new Tabla("Meses comerciales",periodos,mensual),new Tabla("Semanas",periodos,semanal),
            new Tabla("Detalle diario",List.of(c("Fecha",Tipo.TEXTO),c("Estado",Tipo.TEXTO),c("A",Tipo.ENTERO),c("B",Tipo.ENTERO),c("Venta COP",Tipo.COP),c("Presupuesto COP",Tipo.COP),c("Diferencia COP",Tipo.COP),c("Cumplimiento %",Tipo.PORCENTAJE)),diario),
            new Tabla("Asesores",List.of(c("Asesor",Tipo.TEXTO),c("Marcaciones",Tipo.ENTERO),c("Facturas",Tipo.ENTERO),c("Relación %",Tipo.PORCENTAJE),c("Participación %",Tipo.PORCENTAJE)),participacion),
            new Tabla("Asesores por día",List.of(c("Fecha",Tipo.TEXTO),c("Asesor",Tipo.TEXTO),c("Marcaciones",Tipo.ENTERO),c("Facturas",Tipo.ENTERO),c("Relación %",Tipo.PORCENTAJE)),detalleAsesor)
        );
        return new Documento(tienda,rango,hoy,tablas);
    }
    public static Tipo tipoCelda(Tabla tabla,List<Object> fila,int i){
        if(tabla.nombre().equals("Resumen")&&i==1&&fila.get(i) instanceof Number){
            String indicador=String.valueOf(fila.get(0));
            return indicador.endsWith("COP")?Tipo.COP:indicador.startsWith("Alternativa ")?Tipo.ENTERO:indicador.endsWith("%")?Tipo.PORCENTAJE:indicador.equals("Meta equivalente A")?Tipo.DECIMAL:Tipo.ENTERO;
        }
        return tabla.columnas().get(i).tipo();
    }
}
