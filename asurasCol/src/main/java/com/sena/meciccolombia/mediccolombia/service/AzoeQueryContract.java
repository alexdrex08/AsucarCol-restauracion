package com.sena.meciccolombia.mediccolombia.service;

import java.time.*;
import java.time.temporal.ChronoUnit;
import java.util.Objects;
import java.util.Optional;
import java.util.function.Predicate;

/**
 * Azoe 2 / 6.6 P1. Pure read-query contract, not an interpreter, repository or security filter.
 * The server supplies the clock, resolves IDs, and must authorize the actual execution.
 * No existing capability or legacy conversation is replaced by this contract.
 */
public final class AzoeQueryContract {
    private AzoeQueryContract() {}
    public static final int VERSION = 1;
    public static final ZoneId BUSINESS_ZONE = ZoneId.of("America/Bogota");
    public static final LocalDate FIRST_DATE = LocalDate.of(2000, 1, 1);
    public static final LocalDate LAST_DATE = LocalDate.of(2100, 12, 31);
    // Initial planning bound: accommodates a commercial year of 53 weeks.
    public static final long MAX_DAYS = 371;
    public static final int PAGE_SIZE = 8;

    public enum Basis { CALENDAR, COMMERCIAL }
    public enum Grain { DAY, WEEK, MONTH, YEAR, RANGE }
    public enum Coverage { COMPLETE, PARTIAL, NOT_STARTED }
    public enum ComparisonMode { COMPLETE_PERIODS, EQUAL_COMPLETED_DAYS }

    public static LocalDate businessDate(Clock clock) {
        return LocalDate.now(Objects.requireNonNull(clock).withZone(BUSINESS_ZONE));
    }

    private static void require(boolean condition, String message) {
        if (!condition) throw new IllegalArgumentException(message);
    }

    private static LocalDate inBounds(LocalDate day) {
        require(day != null && !day.isBefore(FIRST_DATE) && !day.isAfter(LAST_DATE), "Fecha fuera del intervalo admitido.");
        return day;
    }

    /** Half-open dates: the first day belongs to the interval, the final day does not. */
    public record Slice(LocalDate from, LocalDate untilExclusive) {
        public Slice {
            Objects.requireNonNull(from);
            Objects.requireNonNull(untilExclusive);
            require(!untilExclusive.isBefore(from), "Intervalo invertido.");
        }
        public long days() { return ChronoUnit.DAYS.between(from, untilExclusive); }
        public boolean contains(LocalDate day) {
            return day != null && !day.isBefore(from) && day.isBefore(untilExclusive);
        }
        public LocalDateTime fromLocal() { return from.atStartOfDay(); }
        public LocalDateTime untilLocalExclusive() { return untilExclusive.atStartOfDay(); }
        public Instant fromInstant() { return from.atStartOfDay(BUSINESS_ZONE).toInstant(); }
        public Instant untilInstantExclusive() { return untilExclusive.atStartOfDay(BUSINESS_ZONE).toInstant(); }
    }

    public record Period(Basis basis, Grain grain, Slice dates) {
        public Period {
            Objects.requireNonNull(basis);
            Objects.requireNonNull(grain);
            Objects.requireNonNull(dates);
            require(dates.days() > 0 && dates.days() <= MAX_DAYS, "Rango vacío o demasiado extenso.");
            // A week/commercial period can cross the supported years at either edge.
            require(!dates.from().isBefore(FIRST_DATE.minusDays(6)) &&
                    !dates.untilExclusive().isAfter(LAST_DATE.plusDays(7)) &&
                    dates.untilExclusive().isAfter(FIRST_DATE) && !dates.from().isAfter(LAST_DATE),
                    "Periodo fuera de los límites.");
            var from = dates.from();
            if (grain == Grain.DAY || grain == Grain.RANGE) {
                inBounds(from);
                inBounds(dates.untilExclusive().minusDays(1));
                if (grain == Grain.DAY) require(dates.days() == 1, "Día inválido.");
            } else if (grain == Grain.WEEK) {
                require(from.equals(MarcacionCalculos.inicioSemana(from)) && dates.days() == 7, "Semana inválida.");
            } else {
                YearMonth label = basis == Basis.COMMERCIAL ? MarcacionCalculos.periodo(from) : YearMonth.from(from);
                require(label.getYear() >= 2000 && label.getYear() <= 2100, "Año del periodo inválido.");
                require(grain != Grain.YEAR || label.getMonthValue() == 1, "Año inválido.");
                YearMonth next = label.plusMonths(grain == Grain.YEAR ? 12 : 1);
                require(from.equals(monthStart(basis, label)) && dates.untilExclusive().equals(monthStart(basis, next)),
                        "Periodo no alineado a su calendario.");
            }
        }
        public LocalDate from() { return dates.from(); }
        public LocalDate untilExclusive() { return dates.untilExclusive(); }
        public LocalDate through() { return untilExclusive().minusDays(1); }
    }

    private static LocalDate monthStart(Basis basis, YearMonth month) {
        return basis == Basis.COMMERCIAL ? MarcacionCalculos.semanas(month).get(0) : month.atDay(1);
    }

    public static Period day(Basis basis, LocalDate date) {
        inBounds(date);
        return new Period(basis, Grain.DAY, new Slice(date, date.plusDays(1)));
    }
    public static Period week(Basis basis, LocalDate reference) {
        LocalDate start = MarcacionCalculos.inicioSemana(inBounds(reference));
        return new Period(basis, Grain.WEEK, new Slice(start, start.plusWeeks(1)));
    }
    /** The named month is a label, not the month containing every included date. */
    public static Period month(Basis basis, YearMonth label) {
        Objects.requireNonNull(basis);
        require(label != null && label.getYear() >= 2000 && label.getYear() <= 2100, "Mes inválido.");
        return new Period(basis, Grain.MONTH, new Slice(monthStart(basis, label), monthStart(basis, label.plusMonths(1))));
    }
    public static Period year(Basis basis, int label) {
        Objects.requireNonNull(basis);
        require(label >= 2000 && label <= 2100, "Año inválido.");
        YearMonth january = YearMonth.of(label, 1);
        return new Period(basis, Grain.YEAR, new Slice(monthStart(basis, january), monthStart(basis, january.plusYears(1))));
    }
    /** Human end date is inclusive. Adapters receive only the half-open slice. */
    public static Period range(Basis basis, LocalDate from, LocalDate through) {
        inBounds(from);
        inBounds(through);
        require(!through.isBefore(from), "Rango invertido.");
        return new Period(basis, Grain.RANGE, new Slice(from, through.plusDays(1)));
    }
    /** Resolves a period containing a day, without assuming calendar and commercial labels match. */
    public static Period containing(Basis basis, Grain grain, LocalDate reference) {
        Objects.requireNonNull(basis);
        inBounds(reference);
        YearMonth label = basis == Basis.COMMERCIAL ? MarcacionCalculos.periodo(reference) : YearMonth.from(reference);
        return switch (grain) {
            case DAY -> day(basis, reference);
            case WEEK -> week(basis, reference);
            case MONTH -> month(basis, label);
            case YEAR -> year(basis, label.getYear());
            case RANGE -> throw new IllegalArgumentException("Un rango necesita dos fechas explícitas.");
        };
    }

    public record Observed(Period requested, Slice readable, Coverage coverage, LocalDate asOf) {}
    /**
     * Actuals may include today's ongoing day, but never future dates.
     * Today is partial even when it is the last requested day.
     * This is not a projection or a monetary target.
     */
    public static Observed observe(Period requested, LocalDate today) {
        Objects.requireNonNull(requested);
        inBounds(today);
        if (today.isBefore(requested.from()))
            return new Observed(requested, new Slice(requested.from(), requested.from()), Coverage.NOT_STARTED, today);
        if (!today.isBefore(requested.untilExclusive()))
            return new Observed(requested, requested.dates(), Coverage.COMPLETE, today);
        return new Observed(requested, new Slice(requested.from(), today.plusDays(1)), Coverage.PARTIAL, today);
    }

    public record Comparison(Period current, Period baseline, Slice currentRead, Slice baselineRead,
                             ComparisonMode mode, LocalDate asOf) {}
    private static long completed(Period period, LocalDate today) {
        LocalDate end = today.isBefore(period.untilExclusive()) ? today : period.untilExclusive();
        return Math.max(0, ChronoUnit.DAYS.between(period.from(), end));
    }
    /**
     * Full-period comparisons require both periods closed. Equivalent comparisons use
     * the same count of completed days and omit the ongoing day on both sides.
     * Empty means no comparable elapsed days; it never means zero business results.
     */
    public static Optional<Comparison> compare(Period current, Period baseline, ComparisonMode mode, LocalDate today) {
        Objects.requireNonNull(current);
        Objects.requireNonNull(baseline);
        Objects.requireNonNull(mode);
        inBounds(today);
        require(current.basis() == baseline.basis() && current.grain() == baseline.grain() &&
                !current.dates().equals(baseline.dates()), "Periodos incompatibles.");
        if (mode == ComparisonMode.COMPLETE_PERIODS) {
            if (completed(current, today) < current.dates().days() || completed(baseline, today) < baseline.dates().days())
                return Optional.empty();
            return Optional.of(new Comparison(current, baseline, current.dates(), baseline.dates(), mode, today));
        }
        long days = Math.min(completed(current, today), completed(baseline, today));
        if (days == 0) return Optional.empty();
        return Optional.of(new Comparison(current, baseline, new Slice(current.from(), current.from().plusDays(days)),
                new Slice(baseline.from(), baseline.from().plusDays(days)), mode, today));
    }

    public enum Module { RESTORATIONS, MARKINGS }
    public enum Unit { RECORDS, MARKINGS, COP }
    public enum Metric {
        RESTORATIONS_COUNT(Module.RESTORATIONS, Unit.RECORDS),
        RESTORATIONS_LIST(Module.RESTORATIONS, Unit.RECORDS),
        MARKINGS_COUNT(Module.MARKINGS, Unit.MARKINGS),
        MARKINGS_SALES(Module.MARKINGS, Unit.COP),
        MARKINGS_BUDGET(Module.MARKINGS, Unit.COP);
        private final Module module;
        private final Unit unit;
        Metric(Module module, Unit unit) { this.module = module; this.unit = unit; }
        public Module module() { return module; }
        public Unit unit() { return unit; }
    }
    public enum Group { NONE, DAY, WEEK, MONTH, CURRENT_STATE }
    public enum Owner { AUTHORIZED, OWN }
    public enum MarkType { ALL, A, B }

    public sealed interface Filters permits RestorationFilters, MarkingFilters {}
    /** State is CURRENT state, date is CREATION. IDs must be resolved on the server. */
    public record RestorationFilters(Owner owner, Long stateId, Long clientId) implements Filters {
        public RestorationFilters {
            Objects.requireNonNull(owner);
            require(stateId == null || stateId > 0, "Estado no válido.");
            require(clientId == null || clientId > 0, "Cliente no válido.");
        }
        @Override public String toString() { return "RestorationFilters[" + owner + ", hasState=" + (stateId != null) + ", hasClient=" + (clientId != null) + "]"; }
    }
    /** Store is determined from the server's authenticated scope, never from a chat-supplied ID. */
    public record MarkingFilters(MarkType type) implements Filters {
        public MarkingFilters { Objects.requireNonNull(type); }
    }
    public enum Order { NEWEST_FIRST, OLDEST_FIRST }
    /** A list has a bounded zero-based page; a count or grouped aggregate has no page. */
    public record Page(int index, Order order) {
        public Page {
            require(index >= 0 && index <= 10_000, "Página no válida.");
            Objects.requireNonNull(order);
        }
        public long offset() { return (long) index * PAGE_SIZE; }
    }

    public record Query(Metric metric, Period period, Filters filters, Group group, Page page) {
        public Query {
            Objects.requireNonNull(metric);
            Objects.requireNonNull(period);
            Objects.requireNonNull(filters);
            Objects.requireNonNull(group);
            boolean restorations = metric.module() == Module.RESTORATIONS;
            require(restorations ? filters instanceof RestorationFilters : filters instanceof MarkingFilters, "Filtros incompatibles con el módulo.");
            require(period.basis() == (restorations ? Basis.CALENDAR : Basis.COMMERCIAL), "Calendario incompatible con el módulo.");
            require(group != Group.CURRENT_STATE || restorations, "Agrupación incompatible.");
            require((page != null) == (metric == Metric.RESTORATIONS_LIST), "Paginación incompatible con la métrica.");
            require(metric != Metric.RESTORATIONS_LIST || group == Group.NONE, "No se agrupa una lista de registros.");
            if (metric == Metric.MARKINGS_BUDGET) {
                // Budget is defined for commercial weeks/months/years, not day or type-specific targets.
                require(period.grain() == Grain.WEEK || period.grain() == Grain.MONTH || period.grain() == Grain.YEAR,
                        "Presupuesto requiere un periodo comercial completo.");
                require(((MarkingFilters) filters).type() == MarkType.ALL && group != Group.DAY,
                        "Presupuesto diario o por tipo no definido.");
            }
        }
    }

    /** READY is an eligible read candidate only; the adapter still revalidates scope and identifiers. */
    public record Decision(AzoeCapabilityCatalog.Outcome outcome, Query query) {
        public Decision {
            Objects.requireNonNull(outcome);
            require(outcome == AzoeCapabilityCatalog.Outcome.READY || outcome == AzoeCapabilityCatalog.Outcome.CLARIFICATION ||
                    outcome == AzoeCapabilityCatalog.Outcome.BLOCKED, "Estado de planificación inválido.");
            require((outcome == AzoeCapabilityCatalog.Outcome.READY) == (query != null), "Decisión inconsistente.");
        }
    }
    public static Decision plan(Query query, Predicate<Query> trustedPolicy) {
        var blocked = new Decision(AzoeCapabilityCatalog.Outcome.BLOCKED, null);
        if (trustedPolicy == null) return blocked;
        if (query == null) return new Decision(AzoeCapabilityCatalog.Outcome.CLARIFICATION, null);
        try {
            return trustedPolicy.test(query) ? new Decision(AzoeCapabilityCatalog.Outcome.READY, query) : blocked;
        } catch (RuntimeException ex) {
            return blocked;
        }
    }
}
