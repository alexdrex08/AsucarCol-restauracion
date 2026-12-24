package com.sena.meciccolombia.mediccolombia.service;

import java.time.*;
import java.time.temporal.TemporalAdjusters;
import java.util.*;
import java.util.regex.*;
import static com.sena.meciccolombia.mediccolombia.service.AzoeLenguaje.*;

public final class AzoeRecuento {
    private AzoeRecuento(){}
    public record Estado(Long id,String nombre){}
    public record Filtro(Long usuario,Long estado,String nombreEstado,LocalDate desde,LocalDate hasta,Long cliente){}
    public record Fila(Long id,String spv,String cliente,LocalDateTime fecha){}
    public record Pagina(long total,boolean siguiente,List<Fila> filas){}
    // Scalar projections for advanced queries; no contact or history data.
    public record Dia(LocalDate fecha,long total){}
    public record GrupoEstado(Long id,String nombre,long total){}
    public record EstadoReferencia(long id,String spv,Long estado){}

    public record Interpretacion(Filtro filtro,String error,boolean pedirFecha){}
    public static boolean personal(String n){return tiene(n,"he subido|he registrado|he creado|he hecho|he ingresado|he cargado|he realizado|que hice yo|que registre yo|he tramitado|tramite|subi|registre|cree|hice|ingrese|cargue|realice|mis|mias|mios|por mi|yo");}
    public static boolean cantidad(String n){return tiene(n,"cuantas|cuantos|cantidad|total|numero de|cuanto hay|cuantas hay|lista|listar|listado|muestrame|mostrar");}
    public static boolean lista(String n){return tiene(n,"lista|listar|listado|muestrame|mostrar");}
    public static boolean tema(String n){return tiene(n,"restauraci\\w*|subido|registrado|creado|borrador|garantia|tienda|validacion|taller|entregado|entregadas|entregados|finalizado|finalizadas|abandono|abandonadas|estado|devueltas|devuelto");}
    public static boolean seguimiento(String n){return n.matches("^(y|entonces|ahora|tambien|solo)\\b.*");}
    private static final List<String> MESES=List.of("enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre");
    public static Interpretacion interpretar(String pregunta,LocalDate hoy,LocalDate elegida,Long usuario,List<Estado> estados,Filtro previo,Long cliente){
        String n=normalizar(pregunta);
        boolean seguir=previo!=null&&seguimiento(n);
        Long uid=seguir?previo.usuario():null;
        if(personal(n)){if(usuario==null)return new Interpretacion(null,"No pude identificar tu sesión.",false);uid=usuario;}
        if(tiene(n,"todos los usuarios|todo el equipo|de todos|global"))uid=null;
        Estado estado=null;
        for(Estado e:estados.stream().sorted(Comparator.comparingInt((Estado e)->e.nombre().length()).reversed()).toList())
            if(nombreEn(n,e.nombre())){estado=e;break;}
        if(estado==null){
            String alias=tiene(n,"devueltas|devueltos|devuelta|devuelto|taller")?"devuelto taller":
                tiene(n,"entregadas|entregados")?"entregado":tiene(n,"finalizadas|finalizados|cerradas")?"finalizado":
                tiene(n,"abandonadas|abandonados")?"abandono":tiene(n,"borradores")?"borrador":null;
            if(alias!=null)for(Estado e:estados)if(normalizar(e.nombre()).equals(alias)){estado=e;break;}
        }
        boolean todos=tiene(n,"todos los estados|cualquier estado|sin filtrar estado");
        if(estado==null&&!todos&&tiene(n,"estado|en tienda|en garantia|en validacion|en taller|en abandono|en borrador|finalizadas|abandonadas|devueltas|entregadas"))return new Interpretacion(null,"Indica un estado válido: "+String.join(", ",estados.stream().map(Estado::nombre).toList())+".",false);
        Long eid=todos?null:estado!=null?estado.id():seguir?previo.estado():null;
        String en=todos?null:estado!=null?estado.nombre():seguir?previo.nombreEstado():null;
        // Recuentos por fecha de creación y estado actual; no inferir eventos históricos.
        if(tiene(n,"llegaron|han llegado|se entregaron|han entregado|he entregado|se devolvieron|cambiaron de estado"))
            return new Interpretacion(null,"Por ahora cuento restauraciones por fecha de creación y estado actual, no eventos de cambio de estado. Puedes preguntar por la fecha de llegada de un SPV.",false);
        LocalDate desde=seguir?previo.desde():null,hasta=seguir?previo.hasta():null;
        var tiempo=tiempo(pregunta,hoy,elegida);
        if(tiempo.error()!=null)return new Interpretacion(null,tiempo.error(),true);
        int mes=0;for(int i=0;i<MESES.size();i++)if(tiene(n,MESES.get(i))){mes=i+1;break;}
        Matcher year=Pattern.compile("\\b(20[0-9]{2}|2100)\\b").matcher(n);Integer anio=year.find()?Integer.parseInt(year.group(1)):null;
        try{
            if(tiene(n,"todo el historico|desde siempre")){desde=null;hasta=null;}
            else if(tiene(n,"semana|semanal")){
                LocalDate ref=tiempo.fecha()==null?hoy:tiempo.fecha();
                if(tiene(n,"semana pasada|semana anterior"))ref=ref.minusWeeks(1);
                desde=ref.with(TemporalAdjusters.previousOrSame(DayOfWeek.SUNDAY));hasta=desde.plusDays(6);
            }else if(mes>0||tiene(n,"mes|mensual")){
                YearMonth ym=mes>0?YearMonth.of(anio==null?hoy.getYear():anio,mes):YearMonth.from(tiempo.fecha()==null?hoy:tiempo.fecha());
                if(tiene(n,"mes pasado|mes anterior"))ym=ym.minusMonths(1);
                desde=ym.atDay(1);hasta=ym.atEndOfMonth();
            }else if(tiene(n,"ano|anual")||(anio!=null&&tiempo.fecha()==null)){
                int y=anio==null?hoy.getYear():anio;if(tiene(n,"ano pasado|ano anterior"))y--;
                desde=LocalDate.of(y,1,1);hasta=LocalDate.of(y,12,31);
            }else if(tiempo.fecha()!=null){desde=tiempo.fecha();hasta=desde;}
            else if(tiene(n,"dia|diario|diarias"))return new Interpretacion(null,"Selecciona la fecha que quieres consultar.",true);
            if(tiene(n,"entre|trimestre|quincena|rango")||tiene(n,"desde")&&!tiene(n,"desde siempre"))return new Interpretacion(null,"Consulta un día, semana, mes o año; no un rango arbitrario.",false);
        }catch(DateTimeException ex){return new Interpretacion(null,"Periodo inválido.",true);}
        return new Interpretacion(new Filtro(uid,eid,en,desde,hasta,cliente!=null?cliente:seguir?previo.cliente():null),null,false);
    }
}
