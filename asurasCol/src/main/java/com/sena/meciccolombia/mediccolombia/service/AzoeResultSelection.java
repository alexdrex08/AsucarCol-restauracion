package com.sena.meciccolombia.mediccolombia.service;

import java.time.Duration;
import java.time.Instant;
import java.util.*;

/**
 * Immutable, explicitly scoped result references for 6.6 P2 adapters.
 * Only trusted server reads may create snapshots in the authenticated conversation.
 * This neither loads records, grants permissions nor authorizes writes (6.7).
 */
public final class AzoeResultSelection {
    private AzoeResultSelection() {}
    public static final int MAX_ALL = 200; // Initial in-memory bound; not a bulk-write limit.
    public static final Duration TTL = Duration.ofMinutes(5);
    public enum Scope { PAGE, ALL }

    private static void require(boolean ok, String message) {
        if (!ok) throw new IllegalArgumentException(message);
    }
    public record Ref(long id, String spv) {
        public Ref {
            require(id > 0 && spv != null && spv.matches("[0-9]{10,13}"), "Referencia inválida.");
        }
        @Override public String toString() { return "Ref[redacted]"; }
    }

    public record Snapshot(Scope scope, Integer pageIndex, long total, List<Ref> records,
                           long revision, Instant capturedAt) {
        public Snapshot {
            Objects.requireNonNull(scope);
            Objects.requireNonNull(capturedAt);
            require(total >= 0 && revision > 0, "Resultado inválido.");
            require(records != null && records.size() <= MAX_ALL, "Resultado demasiado extenso.");
            records = List.copyOf(records);
            require(records.stream().map(Ref::id).distinct().count() == records.size() &&
                    records.stream().map(Ref::spv).distinct().count() == records.size(), "Referencias duplicadas.");
            if (scope == Scope.PAGE) {
                require(pageIndex != null && pageIndex >= 0 && pageIndex <= 10_000, "Página inválida.");
                long offset = (long) pageIndex * AzoeQueryContract.PAGE_SIZE;
                require((total == 0 ? offset == 0 : offset < total) &&
                        records.size() == Math.min(AzoeQueryContract.PAGE_SIZE, total - offset),
                        "Página incompleta o fuera del conjunto.");
            } else {
                require(pageIndex == null && total <= MAX_ALL && total == records.size(), "El conjunto completo debe estar materializado dentro del límite.");
            }
        }
        public boolean live(Instant now) {
            return now != null && !now.isBefore(capturedAt) && Duration.between(capturedAt, now).compareTo(TTL) < 0;
        }
        @Override public String toString() { return "Snapshot[" + scope + ", total=" + total + ", size=" + records.size() + "]"; }
    }

    public record Selection(Snapshot snapshot, List<Ref> records) {
        public Selection {
            Objects.requireNonNull(snapshot);
            records = List.copyOf(records);
            Set<Ref> selected = new HashSet<>(records);
            require(selected.size() == records.size() && snapshot.records().containsAll(selected), "La selección no pertenece al resultado.");
            // Preserve the source order rather than a client-provided order.
            records = snapshot.records().stream().filter(selected::contains).toList();
        }
        @Override public String toString() { return "Selection[" + snapshot.scope() + ", size=" + records.size() + "]"; }
    }

    public static Selection start(Snapshot snapshot, long expectedRevision, Instant now) {
        require(snapshot != null && snapshot.revision() == expectedRevision && snapshot.live(now), "Resultado caducado o sustituido.");
        return new Selection(snapshot, snapshot.records());
    }

    /** Narrow to exact SPVs already in this selection. An empty inclusion is explicit, not ALL. */
    public static Selection only(Selection current, Set<String> exactSpvs, long expectedRevision, Instant now) {
        return refine(current, exactSpvs, expectedRevision, now, true);
    }
    /** Exclude exact SPVs already in this selection; an unknown reference must be clarified. */
    public static Selection except(Selection current, Set<String> exactSpvs, long expectedRevision, Instant now) {
        return refine(current, exactSpvs, expectedRevision, now, false);
    }

    private static Selection refine(Selection current, Set<String> exactSpvs, long revision, Instant now, boolean include) {
        require(current != null && current.snapshot().revision() == revision && current.snapshot().live(now), "Resultado caducado o sustituido.");
        require(exactSpvs != null, "Indica las referencias explícitas.");
        Set<String> wanted = Set.copyOf(exactSpvs);
        Set<String> available = new HashSet<>();
        current.records().forEach(r -> available.add(r.spv()));
        require(available.containsAll(wanted), "Una referencia no pertenece a la selección actual.");
        return new Selection(current.snapshot(), current.records().stream().filter(r -> wanted.contains(r.spv()) == include).toList());
    }
}
