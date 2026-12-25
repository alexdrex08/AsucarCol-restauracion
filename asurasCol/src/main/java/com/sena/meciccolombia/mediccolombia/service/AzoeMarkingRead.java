package com.sena.meciccolombia.mediccolombia.service;

import java.time.*;
import java.math.*;
import java.util.*;
import com.sena.meciccolombia.mediccolombia.service.AzoeQueryContract.Period;
import static com.sena.meciccolombia.mediccolombia.service.AzoeQueryContract.*;

/** Pure bounded preparation and aggregation, using persisted daily tariffs and weekly targets. */
final class AzoeMarkingRead {
    private AzoeMarkingRead(){}
    static final int MAX_GROUPS=53;
    record Day(LocalDate date,int a,int b,long tariffA,long tariffB){
        Day {Objects.requireNonNull(date);if(a<0||b<0||tariffA<0||tariffB<0)throw new IllegalArgumentException("Registro de marcaciones inconsistente.");}
        long value(Metric metric,MarkType type){
            long x=metric==Metric.MARKINGS_COUNT?a:Math.multiplyExact((long)a,tariffA),y=metric==Metric.MARKINGS_COUNT?b:Math.multiplyExact((long)b,tariffB);
            return switch(type){case A->x;case B->y;case ALL->Math.addExact(x,y);};
        }
    }
    record Budget(LocalDate week,long amount){
        Budget {Objects.requireNonNull(week);if(week.getDayOfWeek()!=DayOfWeek.SUNDAY||amount<0)throw new IllegalArgumentException("Presupuesto inconsistente.");}
    }
    // Null actual=targets only; empty actual=not started; null target=actuals only.
    record Window(Period period,Slice actual,Slice target){}
    record Prepared(AzoeAdvancedMarking.Request request,Window first,Window second,LocalDate today){}
    record Bucket(Slice dates,long value,int observed,int registered,long configuredTarget,int weeks,int configuredWeeks){
        Long target(){return weeks>0&&weeks==configuredWeeks?configuredTarget:null;}
        boolean hasActual(){return observed>0&&registered>0;}
        BigDecimal fulfillment(){Long t=target();return t==null||t==0||!hasActual()?null:BigDecimal.valueOf(value).multiply(BigDecimal.valueOf(100)).divide(BigDecimal.valueOf(t),2,RoundingMode.HALF_UP);}
    }
    record Summary(Bucket total,List<Bucket> groups){}
    record Report(String store,Summary first,Summary second){}
    static Prepared prepare(AzoeAdvancedMarking.Request req,LocalDate today){
        var q=req.query();var period=q.period();boolean budget=q.metric()==Metric.MARKINGS_BUDGET;
        Window first,second=null;
        if(req.baseline()!=null){
            if(q.group()!=Group.NONE||req.fulfillment()||req.baseline().grain()!=period.grain()||req.baseline().basis()!=period.basis()||req.baseline().equals(period))throw new IllegalArgumentException("Los dos periodos deben ser comparables.");
            if(budget){
                if(req.comparison()!=ComparisonMode.COMPLETE_PERIODS)throw new IllegalArgumentException("El presupuesto se compara por metas completas.");
                first=new Window(period,null,period.dates());second=new Window(req.baseline(),null,req.baseline().dates());
            }else{
                var c=compare(period,req.baseline(),req.comparison(),today).orElseThrow(()->new IllegalArgumentException("No hay días terminados comparables con ese modo. Elige otros periodos o días equivalentes."));
                first=new Window(period,c.currentRead(),null);second=new Window(req.baseline(),c.baselineRead(),null);
            }
        }else first=new Window(period,!budget||req.fulfillment()?observe(period,today).readable():null,budget?period.dates():null);
        buckets(first,q.group());if(second!=null)buckets(second,q.group());return new Prepared(req,first,second,today);
    }
    private static Slice span(Window w){return w.target()!=null?w.target():w.actual();}
    private static List<Slice> buckets(Window w,Group group){
        Slice scope=span(w);
        if(scope==null||scope.days()>MAX_DAYS)throw new IllegalArgumentException("Periodo sin alcance o demasiado amplio.");
        if(w.target()!=null&&(scope.from().getDayOfWeek()!=DayOfWeek.SUNDAY||scope.days()%7!=0))throw new IllegalArgumentException("El presupuesto requiere semanas comerciales completas.");
        if(group==Group.NONE||scope.days()==0)return List.of();
        List<Slice> out=new ArrayList<>();
        for(LocalDate d=scope.from();d.isBefore(scope.untilExclusive());){
            LocalDate next=switch(group){
                case DAY->d.plusDays(1);case WEEK->MarcacionCalculos.inicioSemana(d).plusWeeks(1);
                case MONTH->MarcacionCalculos.semanas(MarcacionCalculos.periodo(d).plusMonths(1)).get(0);
                default->throw new IllegalArgumentException("Desglose no compatible con marcaciones.");
            };
            if(next.isAfter(scope.untilExclusive()))next=scope.untilExclusive();
            out.add(new Slice(d,next));d=next;
            if(out.size()>MAX_GROUPS)throw new IllegalArgumentException("El desglose supera 53 grupos. Reduce el rango o agrupa por semana o mes.");
        }
        return List.copyOf(out);
    }
    static Summary summarize(Query q,Window w,List<Day> days,List<Budget> budgets){
        var dm=new HashMap<LocalDate,Day>();var bm=new HashMap<LocalDate,Budget>();
        for(Day d:days)if(w.actual()==null||!w.actual().contains(d.date())||dm.put(d.date(),d)!=null)throw new IllegalArgumentException("Registro diario fuera del alcance o duplicado.");
        for(Budget b:budgets)if(w.target()==null||!w.target().contains(b.week())||bm.put(b.week(),b)!=null)throw new IllegalArgumentException("Presupuesto fuera del alcance o duplicado.");
        Metric metric=q.metric()==Metric.MARKINGS_COUNT?Metric.MARKINGS_COUNT:Metric.MARKINGS_SALES;MarkType type=((MarkingFilters)q.filters()).type();
        return new Summary(aggregate(span(w),w,dm,bm,metric,type),buckets(w,q.group()).stream().map(s->aggregate(s,w,dm,bm,metric,type)).toList());
    }
    private static Bucket aggregate(Slice s,Window w,Map<LocalDate,Day> dm,Map<LocalDate,Budget> bm,Metric metric,MarkType type){
        long sum=0,configured=0;int observed=0,registered=0,weeks=0,defined=0;
        for(LocalDate d=s.from();d.isBefore(s.untilExclusive());d=d.plusDays(1)){
            if(w.actual()!=null&&w.actual().contains(d)){observed++;Day day=dm.get(d);if(day!=null){registered++;sum=Math.addExact(sum,day.value(metric,type));}}
            if(w.target()!=null&&w.target().contains(d)&&d.getDayOfWeek()==DayOfWeek.SUNDAY){weeks++;Budget b=bm.get(d);if(b!=null){defined++;configured=Math.addExact(configured,b.amount());}}
        }
        return new Bucket(s,sum,observed,registered,configured,weeks,defined);
    }
    static BigDecimal change(long first,long base){return base==0?null:BigDecimal.valueOf(first).subtract(BigDecimal.valueOf(base)).multiply(BigDecimal.valueOf(100)).divide(BigDecimal.valueOf(base),2,RoundingMode.HALF_UP);}
}
