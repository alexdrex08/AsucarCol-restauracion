package com.sena.meciccolombia.mediccolombia.service;

import java.time.*;
import java.util.*;
import static com.sena.meciccolombia.mediccolombia.service.AzoeQueryContract.*;

public final class AzoeQueryContractChecks {
    private AzoeQueryContractChecks() {}
    private static int checks;
    private static void check(boolean ok, String message) {
        checks++;
        if (!ok) throw new AssertionError(message);
    }
    private static void rejected(Runnable action, String message) {
        try { action.run(); }
        catch (IllegalArgumentException | NullPointerException ex) { checks++; return; }
        throw new AssertionError(message);
    }

    private static void dates() {
        LocalDate today = LocalDate.of(2026, 12, 23);
        check(businessDate(Clock.fixed(Instant.parse("2026-12-23T04:59:59Z"), ZoneOffset.UTC)).equals(today.minusDays(1)), "Bogota before midnight");
        check(businessDate(Clock.fixed(Instant.parse("2026-12-23T05:00:00Z"), ZoneOffset.UTC)).equals(today), "Bogota at midnight");
        var day = day(Basis.CALENDAR, today);
        check(day.dates().days() == 1 && day.dates().contains(today) && !day.dates().contains(today.plusDays(1)), "half-open day");
        check(day.dates().fromInstant().equals(Instant.parse("2026-12-23T05:00:00Z")) &&
                day.dates().untilInstantExclusive().equals(Instant.parse("2026-12-24T05:00:00Z")), "instant boundaries");
        check(day.dates().fromLocal().equals(today.atStartOfDay()) && day.through().equals(today), "database local boundaries");
        var week = week(Basis.CALENDAR, today);
        check(week.from().equals(LocalDate.of(2026, 12, 20)) && week.untilExclusive().equals(LocalDate.of(2026, 12, 27)), "business Sunday to Saturday");
        var calendar = month(Basis.CALENDAR, YearMonth.of(2026, 12));
        var commercial = month(Basis.COMMERCIAL, YearMonth.of(2026, 12));
        check(calendar.from().equals(LocalDate.of(2026, 12, 1)) && calendar.through().equals(LocalDate.of(2026, 12, 31)), "calendar December");
        check(commercial.from().equals(LocalDate.of(2026, 11, 29)) && commercial.through().equals(LocalDate.of(2027, 1, 2)), "commercial December crosses year");
        check(containing(Basis.COMMERCIAL, Grain.MONTH, LocalDate.of(2027, 1, 2)).equals(commercial), "day belongs to previous commercial month");
        check(!containing(Basis.CALENDAR, Grain.MONTH, LocalDate.of(2027, 1, 2)).equals(commercial), "calendar not inferred from commercial");
        check(month(Basis.CALENDAR, YearMonth.of(2024, 2)).dates().days() == 29, "leap month");
        check(year(Basis.CALENDAR, 2024).dates().days() == 366 && year(Basis.CALENDAR, 2100).dates().days() == 365, "leap years");
        var r = range(Basis.CALENDAR, LocalDate.of(2026, 12, 19), today);
        check(r.dates().days() == 5 && r.untilExclusive().equals(today.plusDays(1)), "inclusive user range");
        check(range(Basis.CALENDAR, today, today.plusDays(MAX_DAYS - 1)).dates().days() == MAX_DAYS, "maximum range");
        rejected(() -> range(Basis.CALENDAR, today, today.plusDays(MAX_DAYS)), "range overflow accepted");
        rejected(() -> range(Basis.CALENDAR, today, today.minusDays(1)), "reversed range accepted");
        rejected(() -> day(Basis.CALENDAR, FIRST_DATE.minusDays(1)), "old date accepted");
        rejected(() -> day(Basis.CALENDAR, LAST_DATE.plusDays(1)), "future year accepted");
        rejected(() -> month(Basis.CALENDAR, YearMonth.of(2101, 1)), "unsupported month");
        rejected(() -> year(Basis.COMMERCIAL, 1999), "unsupported commercial year");
        rejected(() -> containing(Basis.CALENDAR, Grain.RANGE, today), "single date became range");
        rejected(() -> new AzoeQueryContract.Period(Basis.CALENDAR, Grain.WEEK, new Slice(today, today.plusDays(7))), "unaligned week");
        rejected(() -> new AzoeQueryContract.Period(Basis.COMMERCIAL, Grain.MONTH, calendar.dates()), "calendar month masquerades as commercial");
        rejected(() -> new AzoeQueryContract.Period(Basis.CALENDAR, Grain.DAY, new Slice(today, today)), "empty period");
        for (int y = 2000; y <= 2100; y++) {
            for (Basis basis : Basis.values()) {
                var annual = year(basis, y);
                long sum = 0;
                LocalDate next = annual.from();
                for (int m = 1; m <= 12; m++) {
                    YearMonth label = YearMonth.of(y, m);
                    var p = month(basis, label);
                    check(p.from().equals(next), "months contiguous " + basis + " " + label);
                    check(p.dates().days() > 0 && p.dates().days() <= 35, "month length");
                    if (basis == Basis.COMMERCIAL) {
                        var weeks = MarcacionCalculos.semanas(label);
                        check(p.from().equals(weeks.get(0)) && p.dates().days() == weeks.size() * 7L, "commercial source agreement");
                        for (LocalDate start : weeks) {
                            check(p.dates().contains(start) && p.dates().contains(start.plusDays(6)), "complete commercial week");
                        }
                    } else {
                        check(p.dates().days() == label.lengthOfMonth(), "calendar month length");
                    }
                    sum += p.dates().days();
                    next = p.untilExclusive();
                }
                check(annual.untilExclusive().equals(next) && annual.dates().days() == sum, "year partitions exactly");
                check(annual.dates().days() <= MAX_DAYS, "annual bound");
            }
        }
        check(week(Basis.CALENDAR, FIRST_DATE).dates().contains(FIRST_DATE), "first edge week");
        check(week(Basis.COMMERCIAL, LAST_DATE).dates().contains(LAST_DATE), "last edge week");
    }

    private static void comparisons() {
        LocalDate today = LocalDate.of(2026, 12, 23);
        var december = month(Basis.CALENDAR, YearMonth.of(2026, 12));
        var november = month(Basis.CALENDAR, YearMonth.of(2026, 11));
        var october = month(Basis.CALENDAR, YearMonth.of(2026, 10));
        check(observe(november, today).coverage() == Coverage.COMPLETE, "closed period");
        check(observe(december, today).coverage() == Coverage.PARTIAL &&
                observe(december, today).readable().untilExclusive().equals(today.plusDays(1)), "active period truncated");
        var future = day(Basis.CALENDAR, today.plusDays(1));
        check(observe(future, today).coverage() == Coverage.NOT_STARTED && observe(future, today).readable().days() == 0, "future not counted");
        check(observe(day(Basis.CALENDAR, today), today).coverage() == Coverage.PARTIAL, "today is never complete");
        check(observe(day(Basis.CALENDAR, today.minusDays(1)), today).coverage() == Coverage.COMPLETE, "yesterday completed at midnight");
        check(compare(december, november, ComparisonMode.COMPLETE_PERIODS, today).isEmpty(), "no full comparison of active period");
        var equal = compare(december, november, ComparisonMode.EQUAL_COMPLETED_DAYS, today).orElseThrow();
        check(equal.currentRead().days() == 22 && equal.baselineRead().days() == 22, "equal completed days");
        check(!equal.currentRead().contains(today) && equal.baselineRead().untilExclusive().equals(LocalDate.of(2026, 11, 23)), "ongoing day omitted on both sides");
        var full = compare(november, october, ComparisonMode.COMPLETE_PERIODS, today).orElseThrow();
        check(full.currentRead().days() == 30 && full.baselineRead().days() == 31, "whole periods explicitly retain durations");
        check(compare(day(Basis.CALENDAR, today), day(Basis.CALENDAR, today.minusDays(1)), ComparisonMode.EQUAL_COMPLETED_DAYS, today).isEmpty(), "no elapsed days is not zero");
        rejected(() -> compare(december, december, ComparisonMode.EQUAL_COMPLETED_DAYS, today), "comparison of same interval");
        rejected(() -> compare(december, month(Basis.COMMERCIAL, YearMonth.of(2026, 11)), ComparisonMode.EQUAL_COMPLETED_DAYS, today), "mixed calendar comparison");
        rejected(() -> compare(december, week(Basis.CALENDAR, today), ComparisonMode.EQUAL_COMPLETED_DAYS, today), "mixed grain comparison");
    }

    private static void filters() {
        LocalDate today = LocalDate.of(2026, 12, 23);
        var cal = month(Basis.CALENDAR, YearMonth.from(today));
        var com = month(Basis.COMMERCIAL, YearMonth.from(today));
        var rest = new RestorationFilters(Owner.OWN, 5L, 98765L);
        var all = new MarkingFilters(MarkType.ALL);
        var a = new MarkingFilters(MarkType.A);
        var page = new Page(2, Order.NEWEST_FIRST);
        var count = new Query(Metric.RESTORATIONS_COUNT, cal, rest, Group.CURRENT_STATE, null);
        var list = new Query(Metric.RESTORATIONS_LIST, cal, rest, Group.NONE, page);
        check(count.metric().unit() == Unit.RECORDS && count.filters().equals(rest), "typed restoration count");
        check(list.page().offset() == 16 && PAGE_SIZE == 8, "bounded list offsets");
        check(new Query(Metric.MARKINGS_COUNT, com, a, Group.DAY, null).metric().unit() == Unit.MARKINGS, "marking quantity unit");
        check(new Query(Metric.MARKINGS_SALES, com, all, Group.WEEK, null).metric().unit() == Unit.COP, "sales unit");
        check(new Query(Metric.MARKINGS_BUDGET, com, all, Group.WEEK, null).metric().unit() == Unit.COP, "budget unit");
        rejected(() -> new RestorationFilters(Owner.OWN, 0L, null), "invalid state");
        rejected(() -> new RestorationFilters(Owner.AUTHORIZED, null, -1L), "invalid client");
        rejected(() -> new RestorationFilters(null, null, null), "implicit ownership");
        rejected(() -> new Query(Metric.RESTORATIONS_COUNT, com, rest, Group.NONE, null), "wrong calendar");
        rejected(() -> new Query(Metric.RESTORATIONS_COUNT, cal, all, Group.NONE, null), "wrong filters");
        rejected(() -> new Query(Metric.MARKINGS_COUNT, com, rest, Group.NONE, null), "wrong marking filters");
        rejected(() -> new Query(Metric.MARKINGS_COUNT, com, a, Group.CURRENT_STATE, null), "invalid group");
        rejected(() -> new Query(Metric.RESTORATIONS_LIST, cal, rest, Group.NONE, null), "missing page");
        rejected(() -> new Query(Metric.RESTORATIONS_COUNT, cal, rest, Group.NONE, page), "paged aggregate");
        rejected(() -> new Query(Metric.RESTORATIONS_LIST, cal, rest, Group.MONTH, page), "grouped list");
        rejected(() -> new Query(Metric.MARKINGS_BUDGET, com, a, Group.NONE, null), "budget by type");
        rejected(() -> new Query(Metric.MARKINGS_BUDGET, day(Basis.COMMERCIAL, today), all, Group.NONE, null), "invented daily budget");
        rejected(() -> new Query(Metric.MARKINGS_BUDGET, com, all, Group.DAY, null), "invented daily grouping");
        rejected(() -> new Page(-1, Order.NEWEST_FIRST), "negative page");
        rejected(() -> new Page(10001, Order.NEWEST_FIRST), "oversized page");
        check(plan(count, q -> true).outcome() == AzoeCapabilityCatalog.Outcome.READY, "trusted policy eligible");
        check(plan(count, q -> false).query() == null && plan(count, q -> false).outcome() == AzoeCapabilityCatalog.Outcome.BLOCKED, "policy denies");
        check(plan(count, null).outcome() == AzoeCapabilityCatalog.Outcome.BLOCKED, "no authorization policy");
        check(plan(count, q -> { throw new IllegalStateException(); }).outcome() == AzoeCapabilityCatalog.Outcome.BLOCKED, "policy failure denies");
        check(plan(null, q -> true).outcome() == AzoeCapabilityCatalog.Outcome.CLARIFICATION, "missing query prompts");
        check(!count.toString().contains("98765"), "no client IDs in diagnostics");
    }

    private static List<AzoeResultSelection.Ref> refs(int n) {
        var out = new ArrayList<AzoeResultSelection.Ref>();
        for (int i = 0; i < n; i++) out.add(new AzoeResultSelection.Ref(i + 1, String.format(Locale.ROOT, "539400%06d", i + 1)));
        return out;
    }
    private static void selections() {
        Instant now = Instant.parse("2026-12-23T12:00:00Z");
        var input = refs(8);
        var first = new AzoeResultSelection.Snapshot(AzoeResultSelection.Scope.PAGE, 0, 20, input, 1, now);
        input.clear();
        check(first.records().size() == 8 && first.total() == 20, "visible page is immutable and is not total");
        var selected = AzoeResultSelection.start(first, 1, now);
        String spv = selected.records().get(0).spv(), second = selected.records().get(1).spv();
        var subset = AzoeResultSelection.except(selected, Set.of(spv), 1, now);
        check(subset.records().size() == 7 && subset.records().get(0).spv().equals(second) && subset.snapshot().scope() == AzoeResultSelection.Scope.PAGE, "exclusion preserves page scope and order");
        check(AzoeResultSelection.only(subset, Set.of(second), 1, now).records().size() == 1, "inclusion narrows");
        check(AzoeResultSelection.only(subset, Set.of(), 1, now).records().isEmpty(), "explicit empty is empty");
        check(AzoeResultSelection.except(subset, Set.of(), 1, now).equals(subset), "empty exclusion stable");
        rejected(() -> AzoeResultSelection.only(subset, Set.of(spv), 1, now), "cannot silently re-add an exclusion");
        rejected(() -> AzoeResultSelection.except(selected, Set.of("539400000999"), 1, now), "unknown exclusion");
        rejected(() -> AzoeResultSelection.only(selected, Set.of("0001"), 1, now), "suffix may be ambiguous");
        rejected(() -> AzoeResultSelection.start(first, 2, now), "stale revision");
        rejected(() -> AzoeResultSelection.start(first, 1, now.minusSeconds(1)), "future capture");
        rejected(() -> AzoeResultSelection.start(first, 1, now.plusSeconds(300)), "expires at exactly five minutes");
        check(AzoeResultSelection.start(first, 1, now.plusSeconds(299)).records().size() == 8, "valid just before expiration");
        rejected(() -> AzoeResultSelection.except(selected, Set.of(spv), 1, now.plusSeconds(300)), "stale refinement");
        rejected(() -> new AzoeResultSelection.Snapshot(AzoeResultSelection.Scope.ALL, null, 20, refs(8), 1, now), "page cannot masquerade as all");
        rejected(() -> new AzoeResultSelection.Snapshot(AzoeResultSelection.Scope.ALL, null, 201, refs(201), 1, now), "all bound");
        rejected(() -> new AzoeResultSelection.Snapshot(AzoeResultSelection.Scope.PAGE, 1, 20, refs(7), 1, now), "inconsistent page rejected");
        rejected(() -> new AzoeResultSelection.Snapshot(AzoeResultSelection.Scope.PAGE, 3, 20, List.of(), 1, now), "page past result rejected");
        var last = new AzoeResultSelection.Snapshot(AzoeResultSelection.Scope.PAGE, 2, 20, refs(4), 2, now);
        check(last.records().size() == 4 && last.total() == 20, "last page exact");
        var all = new AzoeResultSelection.Snapshot(AzoeResultSelection.Scope.ALL, null, 20, refs(20), 2, now);
        check(AzoeResultSelection.start(all, 2, now).records().size() == 20, "full materialized snapshot");
        var maxAll = new AzoeResultSelection.Snapshot(AzoeResultSelection.Scope.ALL, null, 200, refs(200), 2, now);
        check(AzoeResultSelection.start(maxAll, 2, now).records().size() == 200, "exact bound accepted");
        var onePage = new AzoeResultSelection.Snapshot(AzoeResultSelection.Scope.PAGE, 0, 8, refs(8), 2, now);
        check(AzoeResultSelection.start(onePage, 2, now).snapshot().scope() == AzoeResultSelection.Scope.PAGE, "one-page total does not implicitly select ALL");
        var zeroPrefix = new AzoeResultSelection.Ref(101, "000000000001");
        check(zeroPrefix.spv().equals("000000000001"), "leading zeros preserved");
        var almostExpired = AzoeResultSelection.only(selected, Set.of(spv), 1, now.plusSeconds(299));
        rejected(() -> AzoeResultSelection.except(almostExpired, Set.of(spv), 1, now.plusSeconds(300)), "refinement never extends expiry");
        rejected(() -> new AzoeResultSelection.Snapshot(AzoeResultSelection.Scope.ALL, null, 2, List.of(first.records().get(0), new AzoeResultSelection.Ref(first.records().get(0).id(), "539400000999")), 1, now), "duplicate internal ID");
        var zero = new AzoeResultSelection.Snapshot(AzoeResultSelection.Scope.PAGE, 0, 0, List.of(), 2, now);
        check(AzoeResultSelection.start(zero, 2, now).records().isEmpty(), "zero result valid");
        rejected(() -> new AzoeResultSelection.Snapshot(AzoeResultSelection.Scope.ALL, null, 2, List.of(first.records().get(0), first.records().get(0)), 1, now), "duplicate identity");
        rejected(() -> new AzoeResultSelection.Snapshot(AzoeResultSelection.Scope.ALL, null, 2, List.of(first.records().get(0), new AzoeResultSelection.Ref(10, spv)), 1, now), "duplicate SPV");
        rejected(() -> new AzoeResultSelection.Ref(0, spv), "invalid internal ID");
        rejected(() -> new AzoeResultSelection.Ref(1, "0001"), "inexact SPV");
        rejected(() -> new AzoeResultSelection.Selection(first, List.of(new AzoeResultSelection.Ref(999, "539400000999"))), "unrelated ref");
        check(!first.toString().contains(spv) && !selected.toString().contains(spv) && !selected.records().get(0).toString().contains(spv), "reference diagnostics redacted");
    }

    public static int run() {
        checks = 0;
        dates();
        comparisons();
        filters();
        selections();
        return checks;
    }
    public static void main(String[] args) {
        System.out.println(run() + " comprobaciones Azoe Query Contract correctas.");
    }
}
