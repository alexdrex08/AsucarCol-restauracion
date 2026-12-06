package com.sena.meciccolombia.mediccolombia.service;

import java.time.*;
import java.time.format.DateTimeFormatter;
import java.math.*;
import java.util.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import lombok.RequiredArgsConstructor;
import com.sena.meciccolombia.mediccolombia.service.MarcacionIntenciones.*;
import com.sena.meciccolombia.mediccolombia.service.MarcacionService.*;
import com.sena.meciccolombia.mediccolombia.service.MarcacionAnalitica.*;

@Service @RequiredArgsConstructor
public class MarcacionAsistente {
    private final MarcacionService servicio;
    private static final MarcacionFormato F=new MarcacionFormato();
    private static final List<String> SUGERENCIAS=List.of("¿Cuánto me falta esta semana?","¿Cómo voy este mes?","¿Cuántas marcaciones necesito por día?","¿Cuánto vendí hoy?","¿Cómo proyecto el cierre del mes?","¿A cuántas marcaciones equivalen $ 450.000?");
    private static final DateTimeFormatter FECHA=DateTimeFormatter.ofPattern("d 'de' MMMM 'de' uuuu",Locale.forLanguageTag("es-CO"));
    public record Dato(String etiqueta,String valor){}
    public record Respuesta(String titulo,String mensaje,List<Dato> datos,List<String> sugerencias,Contexto contexto){}
    private record Periodo(LocalDate inicio,LocalDate fin,BigDecimal presupuesto,long venta,long a,long b,int registrados,int sinRegistro,int disponibles,int futuros,LocalDate mejorDia,Long mejorVenta,List<Asesor> asesores){}
    private static String fecha(LocalDate d){return d.format(FECHA);}
    private static Dato dato(String e,String v){return new Dato(e,v);}
    private static String pesos(Number v){return F.cop(v);}
    private static String numero(Number v){return F.entero(v);}
    private static String pct(Number v){return F.porcentaje(v);}
    private static String intervalo(Periodo p){return fecha(p.inicio())+(p.inicio().equals(p.fin())?"":" al "+fecha(p.fin()));}
    private static Respuesta respuesta(Consulta q,String t,String m,List<Dato> d){return new Respuesta(t,m,List.copyOf(d),SUGERENCIAS,q.contexto());}
    @Transactional(readOnly=true)
    public Respuesta consultar(String texto,YearMonth seleccionado,LocalDate hoy,Contexto previo){
        Consulta q=MarcacionIntenciones.interpretar(texto,seleccionado,hoy,previo);
        if(q.aviso()!=null)return new Respuesta("Aclaremos la consulta",q.aviso(),List.of(),SUGERENCIAS,previo);
        if(q.intencion()==Intencion.AYUDA||q.intencion()==Intencion.DESCONOCIDA)
            return new Respuesta("Consultas disponibles","Puedo consultar ventas, presupuestos, faltantes, ritmo, proyección, tipos A/B y participación de asesores. No ejecuto cambios ni interpreto cualquier pregunta. Prueba una de estas opciones.",List.of(),SUGERENCIAS,previo);
        if(q.intencion()==Intencion.CONVERSION)return conversion(q);
        YearMonth mes=MarcacionCalculos.periodo(q.referencia());
        Resumen resumen=servicio.resumen(mes);
        Informe informe=MarcacionAnalitica.calcular(resumen,hoy);
        Periodo periodo=periodo(q,resumen,hoy);
        return responder(q,periodo,informe);
    }
    private Periodo periodo(Consulta q,Resumen resumen,LocalDate hoy){
        var seleccion=resumen.semanas().stream().filter(s->q.alcance()==Alcance.MES||s.inicio().equals(MarcacionCalculos.inicioSemana(q.referencia()))).toList();
        LocalDate inicio=q.alcance()==Alcance.DIA?q.referencia():seleccion.get(0).inicio();
        LocalDate fin=q.alcance()==Alcance.DIA?q.referencia():seleccion.get(seleccion.size()-1).fin();
        long a=0,b=0,venta=0;BigDecimal presupuesto=BigDecimal.ZERO;boolean completo=true;
        int registrados=0,sin=0,disponibles=0,futuros=0;
        LocalDate mejor=null;Long mejorVenta=null;
        for(Semana s:seleccion){
            if(s.presupuesto()==null)completo=false;
            else if(q.alcance()==Alcance.DIA){
                int pos=(int)java.time.temporal.ChronoUnit.DAYS.between(s.inicio(),inicio);
                presupuesto=MarcacionReporte.cuota(s.presupuesto(),pos,pos);
            }else presupuesto=presupuesto.add(BigDecimal.valueOf(s.presupuesto()));
            for(Dia d:s.dias()){
                if(d.fecha().isBefore(inicio)||d.fecha().isAfter(fin))continue;
                if(d.fecha().isAfter(hoy)){futuros++;disponibles++;continue;}
                if(d.venta()==null){sin++;if(d.fecha().equals(hoy))disponibles++;continue;}
                registrados++;a+=d.a();b+=d.b();venta+=d.venta();
                if(mejorVenta==null||d.venta()>mejorVenta){mejorVenta=d.venta();mejor=d.fecha();}
            }
        }
        List<Asesor> asesores=List.of();
        if(q.intencion()==Intencion.ASESORES){
            if(q.alcance()==Alcance.MES)asesores=resumen.asesores();
            else{
                var acumulado=new TreeMap<String,long[]>();
                for(AsesorDia d:servicio.asesoresRango(inicio,fin)){
                    if(d.fecha().isAfter(hoy))continue;
                    long[] par=acumulado.computeIfAbsent(d.codigo(),k->new long[2]);par[0]+=d.marcaciones();par[1]+=d.facturas();
                }
                asesores=acumulado.entrySet().stream().map(e->new Asesor(e.getKey(),e.getValue()[0],e.getValue()[1],MarcacionCalculos.cumplimiento(e.getValue()[0],e.getValue()[1]))).toList();
            }
        }
        return new Periodo(inicio,fin,completo?presupuesto:null,venta,a,b,registrados,sin,disponibles,futuros,mejor,mejorVenta,asesores);
    }
    private Respuesta conversion(Consulta q){
        long monto=q.monto(),a=MarcacionCalculos.unidadesFaltantes(0,monto,MarcacionCalculos.TARIFA_A),b=MarcacionCalculos.unidadesFaltantes(0,monto,MarcacionCalculos.TARIFA_B);
        var datos=alternativas(q,a,b);agregarMixta(datos,q,BigDecimal.valueOf(monto),b);
        return respuesta(q,"Equivalencia de "+pesos(monto),"Para alcanzar al menos ese importe, puedes elegir una de las alternativas. Se redondea hacia arriba a servicios completos.",datos);
    }
    private static List<Dato> alternativas(Consulta q,long a,long b){
        var datos=new ArrayList<Dato>();
        if(!"B".equals(q.tipo()))datos.add(dato("Solo tipo A",numero(a)+" servicios · "+pesos(a*MarcacionCalculos.TARIFA_A)));
        if(!"A".equals(q.tipo()))datos.add(dato("Solo tipo B",numero(b)+" servicios · "+pesos(b*MarcacionCalculos.TARIFA_B)));
        return datos;
    }
    private static void agregarMixta(List<Dato> datos,Consulta q,BigDecimal faltante,long soloB){
        if(q.tipo()!=null||soloB<2)return;
        long b=soloB/2;
        BigDecimal restante=faltante.subtract(BigDecimal.valueOf(b*MarcacionCalculos.TARIFA_B));
        if(restante.signum()<=0)return;
        long a=restante.divide(BigDecimal.valueOf(MarcacionCalculos.TARIFA_A),0,RoundingMode.CEILING).longValueExact();
        datos.add(dato("Ejemplo mixto",numero(a)+" A + "+numero(b)+" B · "+pesos(a*MarcacionCalculos.TARIFA_A+b*MarcacionCalculos.TARIFA_B)));
    }
    private Respuesta responder(Consulta q,Periodo p,Informe informe){
        var datos=new ArrayList<Dato>();
        String rango=intervalo(p);
        String calidad=p.sinRegistro()>0?" Hay "+p.sinRegistro()+" días transcurridos sin registro; las ventas indicadas son únicamente las registradas.":"";
        if(q.intencion()==Intencion.ASESORES){
            long total=p.asesores().stream().mapToLong(Asesor::marcaciones).sum();
            p.asesores().stream().sorted(Comparator.comparingLong(Asesor::marcaciones).reversed().thenComparing(Asesor::codigo)).limit(20).forEach(x->datos.add(dato(x.codigo(),numero(x.marcaciones())+" marcaciones · "+numero(x.facturas())+" facturas · relación "+pct(x.relacion())+" · participación "+pct(MarcacionCalculos.cumplimiento(x.marcaciones(),total)))));
            return respuesta(q,"Asesores",rango+". "+(datos.isEmpty()?"No hay registros de asesores.":"Participación calculada sobre los registros del equipo, no sobre las ventas generales.")+(p.asesores().size()>20?" Se muestran los 20 primeros.":""),datos);
        }
        if(q.intencion()==Intencion.MEJOR_DIA){
            return respuesta(q,"Mejor día",p.mejorDia()==null?"No hay días registrados en "+rango+".":"El mejor día registrado fue el "+fecha(p.mejorDia())+", con "+pesos(p.mejorVenta())+" en ventas."+calidad,List.of(dato("Periodo",rango)));
        }
        if(q.intencion()==Intencion.TIPOS||q.intencion()==Intencion.VENTA){
            if(p.registrados()==0)return respuesta(q,"Ventas",rango+". No hay registros de marcaciones; esto no significa que las ventas sean cero.",List.of());
            datos.add(dato("Venta registrada",pesos(p.venta())));
            datos.add(dato("Total de servicios",numero(p.a()+p.b())));
            if(!"B".equals(q.tipo()))datos.add(dato("Tipo A",numero(p.a())+" · "+pct(MarcacionCalculos.cumplimiento(p.a(),p.a()+p.b()))));
            if(!"A".equals(q.tipo()))datos.add(dato("Tipo B",numero(p.b())+" · "+pct(MarcacionCalculos.cumplimiento(p.b(),p.a()+p.b()))));
            return respuesta(q,"Ventas y marcaciones",rango+"."+calidad,datos);
        }
        if(q.intencion()==Intencion.PROYECCION){
            BigDecimal promedio=MarcacionCalculos.dividir(p.venta(),p.registrados());
            BigDecimal estimado=p.registrados()==0?null:BigDecimal.valueOf(p.venta()).add(BigDecimal.valueOf(p.venta()).multiply(BigDecimal.valueOf(p.futuros())).divide(BigDecimal.valueOf(p.registrados()),2,RoundingMode.HALF_UP));
            if(q.alcance()==Alcance.MES){promedio=informe.promedioDiario();estimado=informe.proyeccion();}
            datos.add(dato("Promedio por día registrado",pesos(promedio)));datos.add(dato("Proyección",pesos(estimado)));
            datos.add(dato("Días futuros",numero(p.futuros())));
            if(estimado!=null&&p.presupuesto()!=null&&p.presupuesto().signum()>0)datos.add(dato("Cumplimiento proyectado",pct(estimado.multiply(BigDecimal.valueOf(100)).divide(p.presupuesto(),2,RoundingMode.HALF_UP))));
            return respuesta(q,"Proyección de cierre",rango+". "+(estimado==null?"No hay datos suficientes para proyectar.":p.futuros()==0?"El periodo no tiene días futuros; se muestra la venta registrada.":"Estimación basada en el promedio de los días registrados y los días futuros, no una garantía.")+calidad,datos);
        }
        datos.add(dato("Venta registrada",p.registrados()==0?"Sin registros":pesos(p.venta())));
        if(p.presupuesto()==null)return respuesta(q,"Presupuesto pendiente",rango+". Falta configurar el presupuesto de una o más semanas; no puedo calcular un cumplimiento ni faltante fiable."+calidad,datos);
        BigDecimal meta=q.objetivo()==110?p.presupuesto().multiply(new BigDecimal("1.10")).setScale(0,RoundingMode.CEILING):p.presupuesto();
        datos.add(dato("Objetivo "+q.objetivo()+"%",pesos(meta)));
        datos.add(dato("Cumplimiento del objetivo",pct(meta.signum()==0?null:BigDecimal.valueOf(p.venta()).multiply(BigDecimal.valueOf(100)).divide(meta,2,RoundingMode.HALF_UP))));
        if(meta.signum()==0)return respuesta(q,"Presupuesto de cero",rango+". El presupuesto es cero; no existe porcentaje de cumplimiento calculable.",datos);
        if(q.intencion()==Intencion.PRESUPUESTO){
            datos.add(dato("Meta equivalente A",F.decimal(meta.divide(BigDecimal.valueOf(MarcacionCalculos.TARIFA_A),2,RoundingMode.HALF_UP))));
            datos.add(dato("Meta equivalente B",F.decimal(meta.divide(BigDecimal.valueOf(MarcacionCalculos.TARIFA_B),2,RoundingMode.HALF_UP))));
            return respuesta(q,"Presupuesto del periodo",rango+". Las equivalencias son referencias monetarias, no cantidades obligatorias de cada tipo.",datos);
        }
        BigDecimal faltante=meta.subtract(BigDecimal.valueOf(p.venta())).max(BigDecimal.ZERO);
        long a=faltante.divide(BigDecimal.valueOf(MarcacionCalculos.TARIFA_A),0,RoundingMode.CEILING).longValueExact(),b=faltante.divide(BigDecimal.valueOf(MarcacionCalculos.TARIFA_B),0,RoundingMode.CEILING).longValueExact();
        datos.add(dato("Faltante",pesos(faltante)));
        if(faltante.signum()==0)return respuesta(q,"Objetivo alcanzado",rango+". La venta registrada alcanzó el objetivo del "+q.objetivo()+"%. Superávit: "+pesos(BigDecimal.valueOf(p.venta()).subtract(meta))+"."+calidad,datos);
        datos.addAll(alternativas(q,a,b));
        agregarMixta(datos,q,faltante,b);
        if(p.disponibles()>0){
            long porDiaA=(a+p.disponibles()-1)/p.disponibles(),porDiaB=(b+p.disponibles()-1)/p.disponibles();
            datos.add(dato("Días comerciales disponibles",numero(p.disponibles())));
            datos.add(dato("Venta necesaria por día",pesos(faltante.divide(BigDecimal.valueOf(p.disponibles()),2,RoundingMode.HALF_UP))));
            if(!"B".equals(q.tipo()))datos.add(dato("Ritmo solo A",numero(porDiaA)+" servicios diarios"));
            if(!"A".equals(q.tipo()))datos.add(dato("Ritmo solo B",numero(porDiaB)+" servicios diarios"));
        }
        if(q.alcance()==Alcance.MES&&q.objetivo()==100){
            informe.semanas().stream().filter(s->!s.inicio().isAfter(p.fin())&&s.diasDisponibles()>0&&s.objetivo()!=null).findFirst().ifPresent(s->{
                datos.add(dato("Próxima semana con días disponibles",fecha(s.inicio())+" al "+fecha(s.fin())));
                datos.add(dato("Faltante de esa semana",pesos(s.objetivo().faltante())));
                datos.add(dato("Ritmo semanal por día",pesos(s.objetivo().requeridoDiario())));
            });
        }
        String mensaje="Te faltan "+pesos(faltante)+" para alcanzar el "+q.objetivo()+"% del periodo ("+rango+"). ";
        mensaje+=p.disponibles()==0?"No quedan días comerciales disponibles.":"Debes cubrir el faltante antes del "+fecha(p.fin())+". Las alternativas A, B y mixta son escenarios distintos; no se suman. El ritmo se redondea hacia arriba y no conoce tus turnos laborales.";
        return respuesta(q,q.intencion()==Intencion.CUMPLIMIENTO?"Estado del cumplimiento":"Faltante y ritmo necesario",mensaje+calidad,datos);
    }
}
