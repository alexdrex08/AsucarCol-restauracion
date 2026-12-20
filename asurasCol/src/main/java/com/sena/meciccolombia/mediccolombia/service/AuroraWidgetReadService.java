package com.sena.meciccolombia.mediccolombia.service;

import com.sena.meciccolombia.mediccolombia.dao.MarcacionDiariaDAO;
import com.sena.meciccolombia.mediccolombia.dao.RestauracionDAO;
import com.sena.meciccolombia.mediccolombia.dao.AlertaRestauracionDAO;
import com.sena.meciccolombia.mediccolombia.dao.PresupuestoMarcacionDAO;
import com.sena.meciccolombia.mediccolombia.domain.MarcacionDiaria;
import com.sena.meciccolombia.mediccolombia.domain.PresupuestoMarcacion;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;

/** Read-only, minimal aggregates for the existing shared Marcaciones view. */
@Service
public class AuroraWidgetReadService {
    public static final String TODAY = "marcaciones-hoy";
    public static final String BUDGET = "marcaciones-presupuesto-semanal";
    public static final String PROGRESS = "marcaciones-cumplimiento-semanal";
    public static final String PENDING = "restauraciones-pendientes";
    public static final String ALERTS = "restauraciones-alertas";
    public static final String CREATED = "restauraciones-creadas-semana";
    public static final String COMPLETION = "restauraciones-finalizacion";
    public static final String RECENT = "restauraciones-recientes";
    public static final String DELIVERED_WEEK = "restauraciones-entregadas-semana";
    public static final String DELIVERED = "restauraciones-entregadas-hoy";
    public static final String STATES = "restauraciones-por-estado";
    public static final String KINDS = "restauraciones-por-tipo";
    public static final String TREND = "restauraciones-tendencia-7d";
    public static final String SALES = "marcaciones-ventas-semana";
    public static final String REMAINING = "marcaciones-meta-pendiente";
    public static final String COMPARISON = "marcaciones-comparativa-semanal";
    private static final Set<String> MARCACIONES = Set.of(TODAY, BUDGET, PROGRESS, SALES, REMAINING, COMPARISON);
    private static final Set<String> TYPES = Set.of(TODAY, BUDGET, PROGRESS, PENDING, ALERTS, CREATED, COMPLETION, RECENT, DELIVERED, DELIVERED_WEEK, STATES, KINDS, TREND, SALES, REMAINING, COMPARISON);

    private final MarcacionService marcaciones;
    private final MarcacionDiariaDAO days;
    private final PresupuestoMarcacionDAO budgets;
    private final RestauracionDAO restorations;
    private final AlertaRestauracionDAO alerts;
    public AuroraWidgetReadService(MarcacionService marcaciones, MarcacionDiariaDAO days, PresupuestoMarcacionDAO budgets,
                                   RestauracionDAO restorations, AlertaRestauracionDAO alerts) {
        this.marcaciones=marcaciones; this.days=days; this.budgets=budgets; this.restorations=restorations; this.alerts=alerts;
    }

    // No account, store, advisor, entity, parameterized SQL or arbitrary date from the client.
    public record Value(String typeId, String state, BigDecimal value, String reason,
                        LocalDate from, LocalDate through, Integer registeredDays,
                        @com.fasterxml.jackson.annotation.JsonInclude(com.fasterxml.jackson.annotation.JsonInclude.Include.NON_NULL) List<Recent> rows,
                        @com.fasterxml.jackson.annotation.JsonInclude(com.fasterxml.jackson.annotation.JsonInclude.Include.NON_NULL) List<SeriesPoint> series) {
        public Value(String typeId,String state,BigDecimal value,String reason,LocalDate from,LocalDate through,Integer registeredDays,List<Recent> rows){
            this(typeId,state,value,reason,from,through,registeredDays,rows,null);
        }
        public Value(String typeId,String state,BigDecimal value,String reason,LocalDate from,LocalDate through,Integer registeredDays){
            this(typeId,state,value,reason,from,through,registeredDays,null,null);
        }
    }
    public record SeriesPoint(String label,long count,
        @com.fasterxml.jackson.annotation.JsonInclude(com.fasterxml.jackson.annotation.JsonInclude.Include.NON_NULL) Integer registeredDays) {
        public SeriesPoint(String label,long count){this(label,count,null);}
    }
    public record Recent(long id, String suffix, String state, LocalDate date) {}
    public record Result(List<Value> values) {}
    public static boolean validTypes(List<String> types) {
        return types!=null && !types.isEmpty() && types.size()<=TYPES.size()
            && types.stream().allMatch(t->t!=null && TYPES.contains(t))
            && new HashSet<>(types).size()==types.size();
    }

    @Transactional(readOnly=true)
    public Result read(List<String> requested, LocalDate today) {
        if(!validTypes(requested) || today==null) throw new IllegalArgumentException("Consulta inválida");
        List<String> types=List.copyOf(requested);
        Map<String, Value> result=new HashMap<>();
        List<String> marking=types.stream().filter(MARCACIONES::contains).toList();
        if(!marking.isEmpty())for(Value v:readMarcaciones(marking,today).values())result.put(v.typeId(),v);
        if(types.contains(PENDING)||types.contains(COMPLETION)){
            long pending=0,finished=0;
            for(Object[] row:restorations.widgetCountsByFinalState()){
                long count=((Number)row[1]).longValue();
                if(Boolean.TRUE.equals(row[0]))finished+=count;else pending+=count;
            }
            if(types.contains(PENDING))result.put(PENDING,value(PENDING,"ready",BigDecimal.valueOf(pending),null,today,today,null));
            if(types.contains(COMPLETION)){
                long total=pending+finished;
                result.put(COMPLETION,total==0?value(COMPLETION,"empty",null,"no-restorations",today,today,null)
                    :value(COMPLETION,"ready",BigDecimal.valueOf(finished).multiply(BigDecimal.valueOf(100)).divide(BigDecimal.valueOf(total),2,java.math.RoundingMode.HALF_UP),null,today,today,null));
            }
        }
        if(types.contains(ALERTS))result.put(ALERTS,value(ALERTS,"ready",BigDecimal.valueOf(alerts.countByResueltaFalse()),null,today,today,null));
        List<SeriesPoint> trend=types.contains(TREND)?dailySeries(today):null;
        if(trend!=null)result.put(TREND,seriesValue(TREND,today.minusDays(6),today,trend));
        if(types.contains(STATES))result.put(STATES,seriesValue(STATES,today,today,categorySeries(restorations.widgetCountsByStateName())));
        if(types.contains(KINDS))result.put(KINDS,seriesValue(KINDS,today,today,categorySeries(restorations.widgetCountsByTypeName())));
        if(types.contains(CREATED)){
            LocalDate start=MarcacionCalculos.inicioSemana(today);
            long count=trend==null?restorations.countByActivoTrueAndFechaCreacionGreaterThanEqualAndFechaCreacionLessThan(start.atStartOfDay(),today.plusDays(1).atStartOfDay()):
                trend.stream().filter(point->!LocalDate.parse(point.label()).isBefore(start)).mapToLong(SeriesPoint::count).sum();
            result.put(CREATED,value(CREATED,"ready",BigDecimal.valueOf(count),null,start,today,null));
        }
        if(types.contains(DELIVERED)){
            long count=restorations.countByActivoTrueAndFechaEntregaGreaterThanEqualAndFechaEntregaLessThan(today.atStartOfDay(),today.plusDays(1).atStartOfDay());
            result.put(DELIVERED,value(DELIVERED,"ready",BigDecimal.valueOf(count),null,today,today,null));
        }
        if(types.contains(DELIVERED_WEEK)){
            LocalDate start=MarcacionCalculos.inicioSemana(today);
            long count=restorations.countByActivoTrueAndFechaEntregaGreaterThanEqualAndFechaEntregaLessThan(start.atStartOfDay(),today.plusDays(1).atStartOfDay());
            result.put(DELIVERED_WEEK,value(DELIVERED_WEEK,"ready",BigDecimal.valueOf(count),null,start,today,null));
        }
        if(types.contains(RECENT)){
            List<Recent> recent=restorations.widgetRecent(today.plusDays(1).atStartOfDay(),org.springframework.data.domain.PageRequest.of(0,5)).stream().map(row->{
                String spv=(String)row[1];String suffix=spv!=null&&spv.length()>4&&spv.matches(".*[0-9]{4}$")?spv.substring(spv.length()-4):"—";
                return new Recent(((Number)row[0]).longValue(),suffix,(String)row[2],((java.time.LocalDateTime)row[3]).toLocalDate());
            }).toList();
            result.put(RECENT,new Value(RECENT,"ready",BigDecimal.valueOf(recent.size()),null,today,today,null,recent));
        }
        return new Result(types.stream().map(result::get).toList());
    }

    private static Value seriesValue(String type,LocalDate from,LocalDate through,List<SeriesPoint> points){
        long total=points.stream().mapToLong(SeriesPoint::count).reduce(0,Math::addExact);
        return new Value(type,"ready",BigDecimal.valueOf(total),null,from,through,null,null,List.copyOf(points));
    }
    private static List<SeriesPoint> categorySeries(List<Object[]> rows){
        Map<String,Long> grouped=new TreeMap<>();
        for(Object[] row:rows){
            String name=row[0]==null?"":row[0].toString().replaceAll("[\\p{Cc}]"," ").trim();
            if(name.isEmpty())name="Sin clasificación";
            if(name.length()>60)name=name.substring(0,Character.isHighSurrogate(name.charAt(59))?59:60).trim();
            long count=((Number)row[1]).longValue();
            if(count>0)grouped.merge(name,count,Math::addExact);
        }
        long other=grouped.getOrDefault("Otros",0L);grouped.remove("Otros");
        var ordered=grouped.entrySet().stream().sorted(Map.Entry.<String,Long>comparingByValue().reversed().thenComparing(Map.Entry.comparingByKey())).toList();
        List<SeriesPoint> points=new ArrayList<>();
        int limit=ordered.size()<=5&&other==0?5:4;
        for(var item:ordered){if(points.size()<limit)points.add(new SeriesPoint(item.getKey(),item.getValue()));else other=Math.addExact(other,item.getValue());}
        if(other>0)points.add(new SeriesPoint("Otros",other));
        return List.copyOf(points);
    }
    private List<SeriesPoint> dailySeries(LocalDate today){
        LocalDate start=today.minusDays(6);
        Map<LocalDate,Long> counts=new HashMap<>();
        for(Object[] row:restorations.widgetDailyCreated(start.atStartOfDay(),today.plusDays(1).atStartOfDay())){
            LocalDate day=LocalDate.of(((Number)row[0]).intValue(),((Number)row[1]).intValue(),((Number)row[2]).intValue());
            if(day.isBefore(start)||day.isAfter(today))throw new IllegalStateException("Intervalo inválido");
            counts.merge(day,((Number)row[3]).longValue(),Math::addExact);
        }
        return start.datesUntil(today.plusDays(1)).map(day->new SeriesPoint(day.toString(),counts.getOrDefault(day,0L))).toList();
    }

    private static boolean commercialStatistic(String type){
        return SALES.equals(type)||REMAINING.equals(type)||COMPARISON.equals(type);
    }
    private static long salesSum(List<MarcacionDiaria> rows){
        return rows.stream().mapToLong(MarcacionDiaria::getVenta).reduce(0,Math::addExact);
    }
    private Result readMarcaciones(List<String> types,LocalDate today) {
        LocalDate sunday=MarcacionCalculos.inicioSemana(today), saturday=sunday.plusDays(6);
        String store;
        try { store=marcaciones.tienda(); }
        catch(IllegalArgumentException ex) {
            return new Result(types.stream().map(t->value(t,"unavailable",null,"store-not-configured",
                TODAY.equals(t)?today:sunday,TODAY.equals(t)||commercialStatistic(t)?today:saturday,null)).toList());
        }

        // Query only the necessary sources. Reuse the current week's rows for today's
        // total if both widgets are requested; exclude future days from actual sales.
        boolean needsRows=types.contains(PROGRESS)||types.stream().anyMatch(AuroraWidgetReadService::commercialStatistic);
        List<MarcacionDiaria> rows=needsRows
            ? days.findByTiendaAndFechaBetweenOrderByFechaAsc(store,sunday,today) : List.of();
        Optional<MarcacionDiaria> daily=types.contains(TODAY)
            ? (needsRows ? rows.stream().filter(r->today.equals(r.getFecha())).findFirst()
                : days.findByTiendaAndFecha(store,today)) : Optional.empty();
        Long budget=(types.contains(BUDGET)||types.contains(PROGRESS)||types.contains(REMAINING))
            ? budgets.findByTiendaAndInicioSemana(store,sunday).map(PresupuestoMarcacion::getValor).orElse(null)
            : null;
        List<MarcacionDiaria> previous=types.contains(COMPARISON)&&!rows.isEmpty()
            ? days.findByTiendaAndFechaBetweenOrderByFechaAsc(store,sunday.minusWeeks(1),today.minusWeeks(1)) : List.of();
        long sales=needsRows?salesSum(rows):0;
        List<Value> result=new ArrayList<>();
        for(String type:types) {
            switch(type) {
                case TODAY -> result.add(daily.map(d->value(type,"ready",BigDecimal.valueOf(d.getUnidades()),null,today,today,null))
                    .orElseGet(()->value(type,"empty",null,"no-record",today,today,null)));
                case BUDGET -> result.add(budget==null
                    ? value(type,"empty",null,"missing-budget",sunday,saturday,null)
                    : value(type,"ready",BigDecimal.valueOf(budget),null,sunday,saturday,null));
                case PROGRESS -> {
                    int registered=rows.size();
                    if(budget==null) result.add(value(type,"unavailable",null,"missing-budget",sunday,saturday,registered));
                    else if(budget==0) result.add(value(type,"unavailable",null,"zero-budget",sunday,saturday,registered));
                    else if(rows.isEmpty()) result.add(value(type,"empty",null,"no-records",sunday,saturday,0));
                    else {
                        result.add(value(type,"ready",MarcacionCalculos.cumplimiento(sales,budget),null,sunday,saturday,registered));
                    }
                }
                case SALES -> {
                    if(rows.isEmpty())result.add(value(type,"empty",null,"no-records",sunday,today,0));
                    else {
                        List<SeriesPoint> points=rows.stream().map(row->new SeriesPoint(row.getFecha().toString(),row.getVenta())).toList();
                        result.add(new Value(type,"ready",BigDecimal.valueOf(sales),null,sunday,today,rows.size(),null,points));
                    }
                }
                case REMAINING -> {
                    int registered=rows.size();
                    if(budget==null)result.add(value(type,"unavailable",null,"missing-budget",sunday,today,registered));
                    else if(budget==0)result.add(value(type,"unavailable",null,"zero-budget",sunday,today,registered));
                    else if(rows.isEmpty())result.add(value(type,"empty",null,"no-records",sunday,today,0));
                    else result.add(value(type,"ready",BigDecimal.valueOf(Math.max(0,budget-sales)),null,sunday,today,registered));
                }
                case COMPARISON -> {
                    if(rows.isEmpty())result.add(value(type,"empty",null,"no-records",sunday,today,0));
                    else if(previous.isEmpty())result.add(value(type,"unavailable",null,"comparison-incomplete",sunday,today,rows.size()));
                    else result.add(new Value(type,"ready",BigDecimal.valueOf(sales),null,sunday,today,rows.size(),null,List.of(
                        new SeriesPoint("Actual",sales,rows.size()),new SeriesPoint("Anterior",salesSum(previous),previous.size()))));
                }
                default -> throw new IllegalArgumentException("Consulta inválida");
            }
        }
        return new Result(List.copyOf(result));
    }
    private static Value value(String type,String state,BigDecimal amount,String reason,LocalDate from,LocalDate through,Integer days) {
        return new Value(type,state,amount,reason,from,through,days);
    }
}
