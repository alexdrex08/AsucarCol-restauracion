package com.sena.meciccolombia.mediccolombia.service;

import java.time.*;
import java.util.*;
import java.util.function.Predicate;
import static com.sena.meciccolombia.mediccolombia.service.AzoeCapabilityCatalog.*;

final class AzoeCapabilityContractChecks {
    private int checks;
    private void check(boolean condition, String label) {
        if (!condition) throw new AssertionError(label);
        checks++;
    }
    private void outcome(String id, Map<Parameter, ?> parameters, Predicate<Plan> access, Outcome expected) {
        var d = plan(id, parameters, access);
        check(d.outcome() == expected, id + ": " + expected + " != " + d.outcome());
        check((d.plan() != null) == (expected == Outcome.READY || expected == Outcome.CONFIRMATION_REQUIRED), "plan presence");
    }
    private void immutable(Runnable action) {
        try { action.run(); throw new AssertionError("Mutable contract"); }
        catch (UnsupportedOperationException expected) { checks++; }
    }
    @SuppressWarnings({"rawtypes", "unchecked"})
    int run() {
        Predicate<Plan> allow = p -> true;
        check(VERSION == 1, "version");
        var all = discover(c -> true);
        check(all.size() == 16, "catalog size");
        check(all.stream().map(Capability::id).distinct().count() == all.size(), "unique");
        immutable(() -> all.clear());
        for (var c : all) {
            check(find(c.id()).orElseThrow().equals(c), "stable lookup");
            check(Collections.disjoint(c.required(), c.optional()), "disjoint");
            immutable(() -> c.required().add(Parameter.ALIAS));
            immutable(() -> c.optional().add(Parameter.ALIAS));
            if (c.intent() == Intent.WRITE || c.intent() == Intent.PREFERENCE)
                check(c.confirmation() == Confirmation.EXISTING_FLOW, "mutation guard");
            outcome(c.id(), Map.of(), null, Outcome.BLOCKED);
            check(discover(x -> false).isEmpty(), "no permission");
        }
        check(discover(null).isEmpty(), "no policy");
        check(discover(c -> { throw new IllegalStateException(); }).isEmpty(), "policy failure");
        check(discover(c -> c.scope() != Scope.ADMIN).size() == 15, "admin omitted");
        for (String id : List.of("restoration.annotation", "aurora.widget-create", "client.delete", "system.password", "export.sql", "../admin", "RESTORATION.LOOKUP"))
            outcome(id, Map.of(), allow, Outcome.BLOCKED);
        outcome(null, Map.of(), allow, Outcome.BLOCKED);
        for (String code : List.of("0001", "5394000002790", "0000000000"))
            outcome("restoration.lookup", Map.of(Parameter.SPV, code), allow, Outcome.READY);
        for (String code : List.of("123", "12345", "2026-12-21", "5394 000002790", "12345678901234", "SPV 2790", "１２３４"))
            outcome("restoration.lookup", Map.of(Parameter.SPV, code), allow, Outcome.CLARIFICATION);
        outcome("restoration.lookup", Map.of(Parameter.DOCUMENT, "2790"), allow, Outcome.CLARIFICATION);
        outcome("restoration.lookup", Map.of(Parameter.SPV, 2790), allow, Outcome.CLARIFICATION);
        outcome("restoration.lookup", null, allow, Outcome.CLARIFICATION);
        outcome("restoration.lookup", (Map)Map.of("SPV", "2790"), allow, Outcome.CLARIFICATION);
        for (String name : List.of("Héctor", "Héctor Reyes", "María-José", "O’Connor"))
            outcome("client.lookup-name", Map.of(Parameter.NAME, name), allow, Outcome.READY);
        for (String name : List.of("", "   ", "Héctor\nReyes", "a".repeat(121)))
            outcome("client.lookup-name", Map.of(Parameter.NAME, name), allow, Outcome.CLARIFICATION);
        outcome("client.lookup-document", Map.of(Parameter.DOCUMENT, "00001234"), allow, Outcome.READY);
        outcome("client.lookup-document", Map.of(Parameter.DOCUMENT, "1-2-3-4"), allow, Outcome.CLARIFICATION);
        outcome("client.detail", Map.of(Parameter.RECORD_ID, 2L), p -> false, Outcome.BLOCKED);
        outcome("client.detail", Map.of(Parameter.RECORD_ID, 2L), p -> p.parameters().get(Parameter.RECORD_ID).equals(2L), Outcome.READY);
        outcome("client.detail", Map.of(Parameter.RECORD_ID, 2L), p -> { throw new IllegalStateException(); }, Outcome.BLOCKED);
        outcome("client.detail", Map.of(Parameter.RECORD_ID, -2L), allow, Outcome.CLARIFICATION);
        outcome("client.detail", Map.of(Parameter.RECORD_ID, 2), allow, Outcome.CLARIFICATION);
        outcome("system.global-preferences", Map.of(), p -> p.capability().scope() != Scope.ADMIN, Outcome.BLOCKED);
        outcome("system.global-preferences", Map.of(), allow, Outcome.READY);
        outcome("system.own-preferences", Map.of(Parameter.RECORD_ID, 2L), allow, Outcome.CLARIFICATION);
        var original = new EnumMap<Parameter, Object>(Parameter.class);
        original.put(Parameter.RECORD_ID, 9L); original.put(Parameter.STATE_ID, 3L);
        String literal = "Cliente dijo: SPV 0001, teléfono no sirve.";
        original.put(Parameter.OBSERVATION, literal);
        var d = plan("restoration.change-state", original, allow);
        check(d.outcome() == Outcome.CONFIRMATION_REQUIRED, "no write ready");
        original.clear();
        check(d.plan().parameters().get(Parameter.OBSERVATION).equals(literal), "literal and defensive copy");
        check(!d.toString().contains(literal) && !d.plan().toString().contains("0001"), "redacted diagnostics");
        immutable(() -> d.plan().parameters().clear());
        outcome("restoration.change-state", Map.of(Parameter.SPV, "0001", Parameter.STATE_ID, 3L), allow, Outcome.CLARIFICATION);
        outcome("restoration.change-state", Map.of(Parameter.RECORD_ID, 9L, Parameter.STATE_ID, 3L, Parameter.OBSERVATION, "a".repeat(251)), allow, Outcome.CLARIFICATION);
        outcome("restoration.change-state", Map.of(Parameter.RECORD_ID, 9L, Parameter.STATE_ID, 3L), p -> false, Outcome.BLOCKED);
        for (int q : new int[]{0, 1, 1000000})
            outcome("markings.register-today", Map.of(Parameter.QUANTITY, q, Parameter.MARK_TYPE, MarkType.A), allow, Outcome.CONFIRMATION_REQUIRED);
        for (int q : new int[]{-1, 1000001})
            outcome("markings.register-today", Map.of(Parameter.QUANTITY, q, Parameter.MARK_TYPE, MarkType.B), allow, Outcome.CLARIFICATION);
        outcome("markings.register-today", Map.of(Parameter.QUANTITY, 1, Parameter.MARK_TYPE, "A"), allow, Outcome.CLARIFICATION);
        outcome("markings.register-today", Map.of(Parameter.QUANTITY, 1, Parameter.MARK_TYPE, MarkType.A, Parameter.DATE, LocalDate.now()), allow, Outcome.CLARIFICATION);
        outcome("markings.summary", Map.of(Parameter.DATE, LocalDate.of(2026,12,21)), allow, Outcome.READY);
        outcome("markings.summary", Map.of(Parameter.PERIOD, YearMonth.of(2026,12)), allow, Outcome.READY);
        outcome("markings.summary", Map.of(Parameter.DATE, LocalDate.of(2026,12,21), Parameter.PERIOD, YearMonth.of(2026,12)), allow, Outcome.CLARIFICATION);
        outcome("markings.summary", Map.of(Parameter.DATE, LocalDate.of(2026,12,21), Parameter.PERIOD, YearMonth.of(2026,11)), allow, Outcome.CLARIFICATION);
        outcome("markings.summary", Map.of(Parameter.DATE, LocalDate.of(1999,12,21)), allow, Outcome.CLARIFICATION);
        outcome("system.treatment", Map.of(Parameter.TREATMENT_MODE, TreatmentMode.ALIAS, Parameter.ALIAS, "Tivo"), allow, Outcome.CONFIRMATION_REQUIRED);
        outcome("system.treatment", Map.of(Parameter.TREATMENT_MODE, TreatmentMode.ALIAS), allow, Outcome.CLARIFICATION);
        outcome("system.treatment", Map.of(Parameter.TREATMENT_MODE, TreatmentMode.SYSTEM, Parameter.ALIAS, "Tivo"), allow, Outcome.CLARIFICATION);
        outcome("system.treatment", Map.of(Parameter.TREATMENT_MODE, TreatmentMode.ALIAS, Parameter.ALIAS, "<script>"), allow, Outcome.CLARIFICATION);
        outcome("aurora.navigate", Map.of(Parameter.DESTINATION, "restauraciones"), allow, Outcome.READY);
        outcome("aurora.navigate", Map.of(Parameter.DESTINATION, "https://example.test"), allow, Outcome.CLARIFICATION);
        outcome("aurora.navigate", Map.of(Parameter.DESTINATION, "usuarios"), p -> false, Outcome.BLOCKED);
        check(plan("aurora.home-open", Map.of(), allow).plan().capability().confirmation() == Confirmation.LOCAL_GUARDS, "local guards");
        return checks;
    }
    public static void main(String[] args) {
        System.out.println(new AzoeCapabilityContractChecks().run() + " comprobaciones Azoe Capability Contract correctas.");
    }
}
