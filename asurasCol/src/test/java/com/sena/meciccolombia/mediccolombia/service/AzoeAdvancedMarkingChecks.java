package com.sena.meciccolombia.mediccolombia.service;
import java.time.*;
import java.util.*;
import java.math.BigDecimal;
import static com.sena.meciccolombia.mediccolombia.service.AzoeQueryContract.*;
final class AzoeAdvancedMarkingChecks {
    static final LocalDate TODAY=LocalDate.of(2026,12,24);
    static int checks;
    static void check(boolean value,String message){if(!value)throw new AssertionError(message);checks++;}
    static AzoeAdvancedMarking.Request parse(String s,AzoeAdvancedMarking.Request prior){
        check(AzoeAdvancedMarking.candidate(s,prior),"candidate: "+s);
        var r=AzoeAdvancedMarking.parse(s,TODAY,prior);
        check(r.error()==null,s+": "+r.error());return r.request();
    }
    static AzoeAdvancedMarking.Request parse(String s){return parse(s,null);}
    static MarkType type(AzoeAdvancedMarking.Request r){return ((MarkingFilters)r.query().filters()).type();}
    static int run(){
        checks=0;
        var count=parse("Cuántas marcaciones tipo A desde ayer hasta hoy");
        check(type(count)==MarkType.A,"count A");check(count.query().metric()==Metric.MARKINGS_COUNT,"count");check(count.query().period().from().equals(TODAY.minusDays(1)),"start");check(count.query().period().untilExclusive().equals(TODAY.plusDays(1)),"end");
        var b=parse("Y solo tipo B",count);check(type(b)==MarkType.B,"follow B");check(b.query().period().equals(count.query().period()),"retain period");
        var sales=parse("Y ventas",b);check(type(sales)==MarkType.B,"retain type");check(sales.query().metric()==Metric.MARKINGS_SALES,"switch metric");
        var grouped=parse("Y por día",sales);check(grouped.query().group()==Group.DAY,"follow day");check(type(parse("Y ambos tipos",grouped))==MarkType.ALL,"both");
        check(parse("Ventas por semana de los últimos 30 días").query().period().dates().days()==30,"30 days");
        check(parse("Ventas del 1 al 15 de diciembre de 2026").query().period().dates().days()==15,"short range");
        check(parse("Marcaciones entre el 1 de enero de 2026 hasta hoy").query().period().dates().days()==358,"year range");
        check(type(parse("¿Cuánto vendimos tipo B de ayer a hoy?"))==MarkType.B,"sales alias");
        parse("Ventas de la tienda activa desde ayer hasta hoy");
        var compare=parse("Compara ventas este mes con el mes pasado");
        var cmp=AzoeMarkingRead.prepare(compare,TODAY);
        check(compare.query().period().from().equals(LocalDate.of(2026,11,29)),"December start");
        check(compare.query().period().untilExclusive().equals(LocalDate.of(2027,1,3)),"December end");
        check(compare.comparison()==ComparisonMode.EQUAL_COMPLETED_DAYS,"equal mode");
        check(cmp.first().actual().untilExclusive().equals(TODAY),"exclude ongoing day");
        check(cmp.first().actual().days()==cmp.second().actual().days(),"same lengths");
        check(parse("Y solo tipo A",compare).baseline().equals(compare.baseline()),"keep comparison");
        check(parse("Compara ventas noviembre de 2026 con octubre de 2026").comparison()==ComparisonMode.COMPLETE_PERIODS,"closed periods");
        parse("Compara ventas este mes con el mes pasado por días equivalentes");
        parse("Compara este mes con el mes pasado",sales);
        var budget=parse("Presupuesto por semana este mes comercial");
        var bp=AzoeMarkingRead.prepare(budget,TODAY);
        check(bp.first().target().days()==35,"five weeks");check(bp.first().actual()==null,"target only");
        var fulfill=parse("Y cumplimiento",budget);check(fulfill.fulfillment(),"follow fulfillment");
        var fp=AzoeMarkingRead.prepare(fulfill,TODAY);
        check(fp.first().actual().untilExclusive().equals(TODAY.plusDays(1)),"fulfillment through today");
        check(fp.first().target().days()==35,"full target");
        parse("Presupuesto por mes este año comercial");parse("Cumplimiento del presupuesto este mes comercial");
        var bc=AzoeMarkingRead.prepare(parse("Compara presupuestos este mes con el mes pasado"),TODAY);
        check(bc.first().target().days()==35&&bc.second().actual()==null,"compare complete plan");
        for(String s:List.of("Marcaciones desde hoy hasta ayer","Ventas desde el 1 de enero hasta hoy","Ventas desde 2025-01-01 hasta hoy","Ventas tipo A tipo B desde ayer hasta hoy","Ventas por día por mes desde ayer hasta hoy","Ventas de otro cliente desde ayer hasta hoy","Ventas de todas las tiendas desde ayer hasta hoy","Ventas de la tienda 123 desde ayer hasta hoy","Marcaciones del asesor ABC desde ayer hasta hoy","Presupuesto tipo A este mes comercial","Presupuesto por día este mes comercial","Presupuesto desde ayer hasta hoy","Compara presupuestos este mes con el mes pasado por días equivalentes","Compara ventas este mes con ayer","Compara ventas este mes con el mes pasado tipo A","Compara ventas por semana este mes con el mes pasado","Ventas por estado este mes comercial","Cumplimiento del presupuesto desde ayer hasta hoy","Compara cumplimiento este mes comercial con mes pasado","Ventas desde hoy hasta","Ventas mes calendario de diciembre de 2026")){
            check(AzoeAdvancedMarking.candidate(s,null),"reject candidate "+s);check(AzoeAdvancedMarking.parse(s,TODAY,null).error()!=null,"reject "+s);
        }
        for(String s:List.of("hoy vendí 15 marcaciones tipo A","Cuántas marcaciones necesito por día","Cuánto me falta esta semana","Y por estado"))check(!AzoeAdvancedMarking.candidate(s,null),"legacy: "+s);
        var days=List.of(new AzoeMarkingRead.Day(TODAY.minusDays(1),2,1,10000,20000),new AzoeMarkingRead.Day(TODAY,0,3,15000,30000));
        var p=AzoeMarkingRead.prepare(grouped,TODAY);
        var report=AzoeMarkingRead.summarize(grouped.query(),p.first(),days,List.of());
        check(report.total().value()==110000,"historical B sales");
        check(report.groups().size()==2,"two rows");check(report.groups().get(0).value()==20000,"B yesterday");check(report.groups().get(1).value()==90000,"B today");
        var all=parse("Y ambos tipos",grouped);check(AzoeMarkingRead.summarize(all.query(),p.first(),days,List.of()).total().value()==130000,"all historical");
        check(AzoeMarkingRead.summarize(count.query(),p.first(),days,List.of()).total().value()==2,"A units");
        var zero=AzoeMarkingRead.summarize(grouped.query(),p.first(),List.of(new AzoeMarkingRead.Day(TODAY,0,0,10000,20000)),List.of());
        check(!zero.groups().get(0).hasActual()&&zero.groups().get(1).hasActual(),"missing vs recorded zero");
        check(zero.total().observed()==2&&zero.total().registered()==1,"coverage");
        var targets=new ArrayList<AzoeMarkingRead.Budget>();
        for(LocalDate d=bp.first().target().from();d.isBefore(bp.first().target().untilExclusive());d=d.plusWeeks(1))targets.add(new AzoeMarkingRead.Budget(d,100000));
        var full=AzoeMarkingRead.summarize(fulfill.query(),fp.first(),days,targets).total();
        check(full.target()==500000,"full budget");check(full.fulfillment().compareTo(new BigDecimal("26"))==0,"fulfillment");
        targets.remove(0);var partial=AzoeMarkingRead.summarize(fulfill.query(),fp.first(),days,targets).total();
        check(partial.target()==null&&partial.configuredTarget()==400000&&partial.fulfillment()==null,"missing target");
        check(AzoeMarkingRead.change(120,100).compareTo(new BigDecimal("20"))==0,"delta");check(AzoeMarkingRead.change(5,0)==null,"zero base");
        var future=AzoeMarkingRead.prepare(parse("Ventas desde mañana hasta mañana"),TODAY);
        check(future.first().actual().days()==0,"future");
        for(var m:Month.values()){var d=YearMonth.of(2026,m);var q=month(Basis.COMMERCIAL,d);check(q.dates().days()==28||q.dates().days()==35,"month length "+m);check(q.from().getDayOfWeek()==DayOfWeek.SUNDAY,"Sunday "+m);}
        for(var bad:List.of(List.of(days.get(0),days.get(0)),List.of(new AzoeMarkingRead.Day(TODAY.plusDays(1),1,0,1,1)))){
            try{AzoeMarkingRead.summarize(grouped.query(),p.first(),bad,List.of());throw new AssertionError("bad rows accepted");}catch(IllegalArgumentException expected){checks++;}
        }
        try{AzoeMarkingRead.prepare(parse("Ventas por día de los últimos 54 días"),TODAY);throw new AssertionError("too many groups");}catch(IllegalArgumentException expected){checks++;}
        return checks;
    }
    public static void main(String[] args){System.out.println(run()+" comprobaciones de consultas comerciales correctas.");}
}
