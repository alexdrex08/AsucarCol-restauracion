package com.sena.meciccolombia.mediccolombia.service;

import java.time.*;
import static com.sena.meciccolombia.mediccolombia.service.AzoeQueryContract.*;
import static com.sena.meciccolombia.mediccolombia.service.AzoeAdvancedRestoration.*;

final class AzoeAdvancedRestorationChecks {
    private static final LocalDate TODAY=LocalDate.of(2026,12,23);
    private static final AzoeRecuento.Filtro PREV=new AzoeRecuento.Filtro(7L,3L,"Tienda",TODAY.minusDays(2),TODAY,null);
    private static int checks;
    private static void check(boolean condition,String message){checks++;if(!condition)throw new AssertionError(message);}
    private static Request read(String q){
        check(candidate(q,true),"candidate: "+q);
        var result=parse(q,TODAY,PREV);
        check(result.error()==null,"parse: "+q+" "+result.error());
        return result.request();
    }
    private static void action(String q,Action expected){
        var cmd=selection(q,true);check(cmd!=null&&cmd.action()==expected,"selection: "+q);
    }
    static int run(){
        checks=0;
        var q=read("¿Cuántas restauraciones he subido entre 01/12/2026 y 15/12/2026?");
        check(Boolean.TRUE.equals(q.own())&&!q.list()&&q.period().from().equals(LocalDate.of(2026,12,1))&&q.period().through().equals(LocalDate.of(2026,12,15)),"own inclusive");
        q=read("Lista de restauraciones en Garantía del 1 al 15 de diciembre de 2026");
        check(q.list()&&q.state().equals("garantia"),"list filter");
        q=read("Muéstrame mis restauraciones de los últimos 7 días");
        check(q.list()&&q.own()&&q.period().dates().days()==7&&q.period().through().equals(TODAY),"last days");
        q=read("Cuántas restauraciones en tienda desde 2026-12-01 hasta 2026-12-20");
        check(q.state().equals("tienda")&&q.period().dates().days()==20,"iso range");
        q=read("Restauraciones por estado este mes");
        check(q.group()==Group.CURRENT_STATE&&q.period().grain()==Grain.MONTH,"state");
        q=read("Compara mis restauraciones de noviembre de 2026 con octubre de 2026");
        check(q.own()&&q.comparison()==ComparisonMode.COMPLETE_PERIODS&&q.baseline().from().equals(LocalDate.of(2026,10,1)),"complete");
        q=read("Compara restauraciones este mes con el mes pasado");
        check(q.comparison()==ComparisonMode.EQUAL_COMPLETED_DAYS&&compare(q.period(),q.baseline(),q.comparison(),TODAY).orElseThrow().currentRead().days()==22,"partial comparison");
        q=read("Y por estado");
        check(q.followup()&&q.group()==Group.CURRENT_STATE&&q.period().from().equals(PREV.desde()),"followup");
        q=read("Lista de restauraciones en garantía del 1 al 15 de diciembre de 2026 del cliente Héctor");
        check(q.client().equals("hector")&&q.state().equals("garantia"),"client");
        q=read("Restauraciones por semana entre 2026-01-01 y 2026-12-31");
        check(q.group()==Group.WEEK&&observe(q.period(),TODAY).coverage()==Coverage.PARTIAL,"week");
        q=read("Restauraciones por día del 28 al 29 de febrero de 2024");
        check(q.period().through().equals(LocalDate.of(2024,2,29)),"leap");
        for(String bad:new String[]{"Restauraciones entre 01/12/2026 y 31/02/2026","Restauraciones entre 01/12/2026 y 01/11/2026","Lista de restauraciones desde 2026-12-01","Restauraciones de los últimos 372 días","Restauraciones de los últimos 0 días","Restauraciones por estado por mes este mes","Compara restauraciones hoy con noviembre de 2026","Cuántas restauraciones llegaron entre 01/12/2026 y 15/12/2026","Restauraciones por estado en tienda y garantía este mes","Restauraciones entre 1 y 15 de diciembre","Restauraciones por estado este mes del cliente Héctor en tienda"})
            check(parse(bad,TODAY,PREV).error()!=null,"reject "+bad);
        // P2.1: articles, natural connectors and relative endpoints on the same server date.
        for(String phrase:new String[]{
                "Restauraciones entre el 1 de enero de 2026 hasta hoy",
                "Restauraciones entre el 1 de enero de 2026 y hoy",
                "Restauraciones desde el 1 de enero de 2026 hasta hoy",
                "Restauraciones desde 01/01/2026 a hoy",
                "Restauraciones del 1 de enero de 2026 al día de hoy",
                "Cuántas restauraciones hay desde el 1 de enero de 2026 hasta hoy"}){
            q=read(phrase);
            check(q.period().from().equals(LocalDate.of(2026,1,1))&&q.period().through().equals(TODAY)&&!q.list()&&q.state()==null,"same inclusive period "+phrase);
            check(observe(q.period(),TODAY).coverage()==Coverage.PARTIAL,"today is partial");
        }
        for(String phrase:new String[]{"Restauraciones de ayer a hoy","Restauraciones entre ayer y hoy","Restauraciones desde ayer hasta el día de hoy"}){
            q=read(phrase);check(q.period().from().equals(TODAY.minusDays(1))&&q.period().through().equals(TODAY),"relative endpoints");
        }
        for(String phrase:new String[]{"Restauraciones entre el 1 y el 15 de diciembre de 2026","Restauraciones entre el 1 hasta el 15 de diciembre de 2026","Restauraciones desde el 1 hasta el 15 de diciembre de 2026"}){
            q=read(phrase);check(q.period().from().equals(LocalDate.of(2026,12,1))&&q.period().through().equals(LocalDate.of(2026,12,15)),"short inclusive date");
        }
        q=read("Cuántas restauraciones he hecho en Garantía desde el 1 de enero de 2026 hasta hoy");
        check(q.own()&&q.state().equals("garantia"),"ownership and state retained");
        q=read("Muéstrame la lista de restauraciones entre ayer y hoy");
        check(q.list()&&selection("Muéstrame la lista de restauraciones entre ayer y hoy",true)==null,"explicit new list");
        action("Muéstrame la lista de restauraciones seleccionadas",Action.CLARIFY);
        q=read("Restauraciones por mes entre el 1 de enero de 2026 hasta hoy");
        check(q.group()==Group.MONTH,"natural range grouped");
        q=read("Cuántas restauraciones se han registrado desde ayer hasta hoy");
        check(q.own()==null&&q.state()==null,"global count");
        q=read("Restauraciones desde "+TODAY.minusDays(370)+" hasta hoy");
        check(q.period().dates().days()==371,"inclusive cap");
        q=read("Restauraciones de mañana a mañana");
        check(observe(q.period(),TODAY).coverage()==Coverage.NOT_STARTED,"future not zero");
        for(String bad:new String[]{"Restauraciones entre el 1 de enero hasta hoy","Restauraciones entre hoy y ayer","Restauraciones desde "+TODAY.minusDays(371)+" hasta hoy","Restauraciones entre el 30 de febrero de 2026 y hoy","Restauraciones de ayer a","Restauraciones entre ayer y hoy y mañana","Restauraciones desde el 1 de enero de 2026 hasta","Restauraciones hasta hoy"})
            check(candidate(bad,false)&&parse(bad,TODAY,PREV).error()!=null,"reject malformed or over-limit: "+bad);
        var january=LocalDate.of(2027,1,1);
        var rollover=parse("Restauraciones entre ayer y hoy",january,null);
        check(rollover.error()==null&&rollover.request().period().from().equals(LocalDate.of(2026,12,31))&&rollover.request().period().through().equals(january),"year rollover");
        // Single-day legacy queries are not reclassified just because a relative date occurs.
        check(!candidate("Cuántas restauraciones de ayer",false),"legacy single-day");
        check(!candidate("cuantas restauraciones desde siempre",false),"legacy history");
        check(!candidate("abre clientes",false),"navigation");
        check(!candidate("cambia SPV 1234 a garantía",false),"write");
        action("Seleccionar página actual",Action.PAGE);action("Seleccionar conjunto completo",Action.ALL);
        action("Página siguiente de selección",Action.NEXT);action("Página anterior de selección",Action.PREVIOUS);
        action("¿Cuántas quedaron?",Action.COUNT);action("Ver selección",Action.SHOW);
        action("Excluye SPV 12345678901, SPV 12345678902",Action.EXCLUDE);
        check(selection("Solo SPV 12345678901",true).spvs().size()==1,"exact only");
        action("Excluye SPV 1234",Action.CLARIFY);action("Excluye SPV 12345678901, 12345678901",Action.CLARIFY);
        action("Muestrame todas",Action.CLARIFY);
        check(selection("¿Cuántas de la selección están en Tienda?",true).state().equals("tienda"),"state within selection");
        check(selection("Solo mis restauraciones",true)==null,"not a selection command");
        for(String write:new String[]{"Cambia esas restauraciones a tienda","Cambia todas las restauraciones de esta página a tienda excepto SPV 12345678901","Anota en la seleccion recibido","Actualiza el conjunto a garantía"})
            check(mutationOnSet(write,true),"guard "+write);
        check(!mutationOnSet("Cambia SPV 1234 a tienda con observación cliente dice esas restauraciones",true),"literal observation");
        check(!mutationOnSet("Anota SPV 1234: esas restauraciones",true),"literal annotation");
        check(!mutationOnSet("Cambia SPV 1234, 1235 a Garantía",true),"explicit batch");
        return checks;
    }
    public static void main(String[] args){System.out.println(run()+" comprobaciones de lenguaje avanzado correctas.");}
}
