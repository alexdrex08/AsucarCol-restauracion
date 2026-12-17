package com.sena.meciccolombia.mediccolombia.service;

import com.sena.meciccolombia.mediccolombia.dao.MarcacionDiariaDAO;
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
    private static final Set<String> TYPES = Set.of(TODAY, BUDGET, PROGRESS);

    private final MarcacionService marcaciones;
    private final MarcacionDiariaDAO days;
    private final PresupuestoMarcacionDAO budgets;
    public AuroraWidgetReadService(MarcacionService marcaciones, MarcacionDiariaDAO days, PresupuestoMarcacionDAO budgets) {
        this.marcaciones=marcaciones; this.days=days; this.budgets=budgets;
    }

    // No account, store, advisor, entity, parameterized SQL or arbitrary date from the client.
    public record Value(String typeId, String state, BigDecimal value, String reason,
                        LocalDate from, LocalDate through, Integer registeredDays) {}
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
        LocalDate sunday=MarcacionCalculos.inicioSemana(today), saturday=sunday.plusDays(6);
        String store;
        try { store=marcaciones.tienda(); }
        catch(IllegalArgumentException ex) {
            return new Result(types.stream().map(t->value(t,"unavailable",null,"store-not-configured",
                TODAY.equals(t)?today:sunday,TODAY.equals(t)?today:saturday,null)).toList());
        }

        // Query only the necessary sources. Reuse the current week's rows for today's
        // total if both widgets are requested; exclude future days from actual sales.
        List<MarcacionDiaria> rows=types.contains(PROGRESS)
            ? days.findByTiendaAndFechaBetweenOrderByFechaAsc(store,sunday,today) : List.of();
        Optional<MarcacionDiaria> daily=types.contains(TODAY)
            ? (types.contains(PROGRESS) ? rows.stream().filter(r->today.equals(r.getFecha())).findFirst()
                : days.findByTiendaAndFecha(store,today)) : Optional.empty();
        Long budget=(types.contains(BUDGET)||types.contains(PROGRESS))
            ? budgets.findByTiendaAndInicioSemana(store,sunday).map(PresupuestoMarcacion::getValor).orElse(null)
            : null;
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
                        long sales=rows.stream().mapToLong(MarcacionDiaria::getVenta).sum();
                        result.add(value(type,"ready",MarcacionCalculos.cumplimiento(sales,budget),null,sunday,saturday,registered));
                    }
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
