package com.sena.meciccolombia.mediccolombia.service;

import java.time.LocalDate;
import java.util.*;
import java.util.function.Predicate;

/**
 * Azoe 2 P1: pure, versioned capability and planning contract.
 * Not an execution engine or security filter. Only trusted server adapters may
 * supply authorization predicates; existing services must revalidate at execution.
 * No endpoint, persistence, external AI, or change to the legacy interpreter.
 */
public final class AzoeCapabilityCatalog {
    public static final int VERSION = 1;
    private AzoeCapabilityCatalog() {}

    public enum Module { RESTAURACIONES, CLIENTES, MARCACIONES, SISTEMA, AURORA }
    public enum Intent { READ, NAVIGATION, UI_ACTION, PREFERENCE, WRITE }
    public enum Scope { AUTHENTICATED, RESOURCE, CURRENT_STORE, OWN_ACCOUNT, ADMIN, CURRENT_WORKSPACE }
    public enum Confirmation { NONE, EXISTING_FLOW, LOCAL_GUARDS }
    public enum Adapter { RESTORATIONS, CLIENTS, MARKINGS, SYSTEM, NAVIGATION, WORKSPACE, OPERATIONS, TREATMENT }
    public enum Outcome { READY, CONFIRMATION_REQUIRED, CLARIFICATION, EMPTY, ERROR, BLOCKED, CANCELLED, EXPIRED }
    public enum Parameter {
        SPV, DOCUMENT, NAME, RECORD_ID, STATE_ID, OBSERVATION, DATE,
        PERIOD, QUANTITY, MARK_TYPE, DESTINATION, WINDOW_ID, TREATMENT_MODE, ALIAS;

        boolean accepts(Object value) {
            return switch (this) {
                case SPV -> value instanceof String s && s.matches("[0-9]{4}|[0-9]{10,13}");
                case DOCUMENT -> value instanceof String s && s.matches("[0-9]{4,20}");
                case NAME -> value instanceof String s && text(s, 120);
                case RECORD_ID, STATE_ID -> value instanceof Long n && n > 0;
                case OBSERVATION -> value instanceof String s && s.length() <= 250 && !s.contains("\u0000");
                case DATE -> value instanceof LocalDate d && d.getYear() >= 2000 && d.getYear() <= 2100;
                case PERIOD -> value instanceof java.time.YearMonth m && m.getYear() >= 2000 && m.getYear() <= 2100;
                case QUANTITY -> value instanceof Integer n && n >= 0 && n <= 1_000_000;
                case MARK_TYPE -> value instanceof MarkType;
                case DESTINATION, WINDOW_ID -> value instanceof String s && s.matches("[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}");
                case TREATMENT_MODE -> value instanceof TreatmentMode;
                case ALIAS -> value instanceof String s && validAlias(s);
            };
        }
        private static boolean validAlias(String s) {
            try { AzoeTrato.validarAlias(s); return true; }
            catch (IllegalArgumentException ex) { return false; }
        }
        private static boolean text(String s, int max) {
            return !s.isBlank() && s.length() <= max && s.codePoints().noneMatch(Character::isISOControl);
        }
    }
    public enum MarkType { A, B }
    public enum TreatmentMode { SYSTEM, ALIAS, LATER }

    public record Capability(String id, Module module, Intent intent, Scope scope,
                             Adapter adapter, Confirmation confirmation,
                             Set<Parameter> required, Set<Parameter> optional) {
        public Capability {
            Objects.requireNonNull(id);
            Objects.requireNonNull(module);
            Objects.requireNonNull(intent);
            Objects.requireNonNull(scope);
            Objects.requireNonNull(adapter);
            Objects.requireNonNull(confirmation);
            required = Set.copyOf(required);
            optional = Set.copyOf(optional);
            if (!id.matches("[a-z]+(?:[.-][a-z]+)+") || !Collections.disjoint(required, optional))
                throw new IllegalArgumentException("Invalid capability");
            if ((intent == Intent.WRITE || intent == Intent.PREFERENCE) && confirmation != Confirmation.EXISTING_FLOW)
                throw new IllegalArgumentException("Mutation must use an existing guarded flow");
        }
    }

    private static Capability cap(String id, Module module, Intent intent, Scope scope, Adapter adapter,
                                  Confirmation confirmation, Set<Parameter> required, Parameter... optional) {
        return new Capability(id, module, intent, scope, adapter, confirmation, required, Set.of(optional));
    }

    // Only existing flows selected for migration. Some legacy flows (e.g. bulk operations)
    // deliberately remain outside this initial typed subset. Future capabilities are not advertised.
    private static final List<Capability> CATALOG = List.of(
        cap("restoration.lookup", Module.RESTAURACIONES, Intent.READ, Scope.RESOURCE, Adapter.RESTORATIONS, Confirmation.NONE, Set.of(Parameter.SPV)),
        cap("restoration.detail", Module.RESTAURACIONES, Intent.READ, Scope.RESOURCE, Adapter.RESTORATIONS, Confirmation.NONE, Set.of(Parameter.RECORD_ID)),
        cap("restoration.history", Module.RESTAURACIONES, Intent.READ, Scope.RESOURCE, Adapter.RESTORATIONS, Confirmation.NONE, Set.of(Parameter.RECORD_ID)),
        cap("restoration.change-state", Module.RESTAURACIONES, Intent.WRITE, Scope.RESOURCE, Adapter.OPERATIONS, Confirmation.EXISTING_FLOW, Set.of(Parameter.RECORD_ID, Parameter.STATE_ID), Parameter.OBSERVATION),
        cap("client.lookup-document", Module.CLIENTES, Intent.READ, Scope.RESOURCE, Adapter.CLIENTS, Confirmation.NONE, Set.of(Parameter.DOCUMENT)),
        cap("client.lookup-name", Module.CLIENTES, Intent.READ, Scope.RESOURCE, Adapter.CLIENTS, Confirmation.NONE, Set.of(Parameter.NAME)),
        cap("client.detail", Module.CLIENTES, Intent.READ, Scope.RESOURCE, Adapter.CLIENTS, Confirmation.NONE, Set.of(Parameter.RECORD_ID)),
        cap("client.restorations", Module.CLIENTES, Intent.READ, Scope.RESOURCE, Adapter.CLIENTS, Confirmation.NONE, Set.of(Parameter.RECORD_ID)),
        cap("markings.summary", Module.MARCACIONES, Intent.READ, Scope.CURRENT_STORE, Adapter.MARKINGS, Confirmation.NONE, Set.of(), Parameter.PERIOD, Parameter.DATE),
        cap("markings.register-today", Module.MARCACIONES, Intent.WRITE, Scope.CURRENT_STORE, Adapter.OPERATIONS, Confirmation.EXISTING_FLOW, Set.of(Parameter.QUANTITY, Parameter.MARK_TYPE)),
        cap("system.own-preferences", Module.SISTEMA, Intent.READ, Scope.OWN_ACCOUNT, Adapter.SYSTEM, Confirmation.NONE, Set.of()),
        cap("system.global-preferences", Module.SISTEMA, Intent.READ, Scope.ADMIN, Adapter.SYSTEM, Confirmation.NONE, Set.of()),
        cap("system.treatment", Module.SISTEMA, Intent.PREFERENCE, Scope.OWN_ACCOUNT, Adapter.TREATMENT, Confirmation.EXISTING_FLOW, Set.of(Parameter.TREATMENT_MODE), Parameter.ALIAS),
        cap("aurora.navigate", Module.AURORA, Intent.NAVIGATION, Scope.CURRENT_WORKSPACE, Adapter.NAVIGATION, Confirmation.LOCAL_GUARDS, Set.of(Parameter.DESTINATION)),
        cap("aurora.home-open", Module.AURORA, Intent.UI_ACTION, Scope.CURRENT_WORKSPACE, Adapter.NAVIGATION, Confirmation.LOCAL_GUARDS, Set.of()),
        cap("aurora.windows-list", Module.AURORA, Intent.READ, Scope.CURRENT_WORKSPACE, Adapter.WORKSPACE, Confirmation.NONE, Set.of())
    );
    private static final Map<String, Capability> INDEX;
    static {
        var index = new LinkedHashMap<String, Capability>();
        for (Capability c : CATALOG)
            if (index.put(c.id(), c) != null) throw new IllegalStateException("Duplicate capability");
        INDEX = Collections.unmodifiableMap(index);
    }
    public static Optional<Capability> find(String id) {
        return id == null ? Optional.empty() : Optional.ofNullable(INDEX.get(id));
    }

    /** Discovery is filtered by a trusted, current-session policy, not by request text. */
    public static List<Capability> discover(Predicate<Capability> policy) {
        if (policy == null) return List.of();
        return CATALOG.stream().filter(c -> permitted(() -> policy.test(c))).toList();
    }

    public record Plan(Capability capability, Map<Parameter, Object> parameters) {
        public Plan {
            Objects.requireNonNull(capability);
            parameters = Map.copyOf(parameters);
        }
        // Never include raw identifiers, names or observations in default diagnostic text.
        @Override public String toString() { return "Plan[" + capability.id() + ", fields=" + parameters.keySet() + "]"; }
    }
    /** Only READY and CONFIRMATION_REQUIRED may carry a validated plan. */
    public record Decision(Outcome outcome, Plan plan) {
        public Decision {
            Objects.requireNonNull(outcome);
            if ((outcome == Outcome.READY || outcome == Outcome.CONFIRMATION_REQUIRED) != (plan != null))
                throw new IllegalArgumentException("Invalid decision");
        }
    }
    private static Decision denied() { return new Decision(Outcome.BLOCKED, null); }
    private static boolean permitted(java.util.function.BooleanSupplier policy) {
        try { return policy.getAsBoolean(); }
        catch (RuntimeException ex) { return false; }
    }

    /**
     * Checks a candidate without invoking any service. A successful decision only
     * means eligible for an adapter, never permission to write or proof of execution.
     * Policy must recheck the actual resolved resource, actor and current scope.
     */
    public static Decision plan(String id, Map<Parameter, ?> supplied, Predicate<Plan> policy) {
        Capability c = find(id).orElse(null);
        if (c == null || policy == null) return denied();
        if (supplied == null) return new Decision(Outcome.CLARIFICATION, null);
        var values = new EnumMap<Parameter, Object>(Parameter.class);
        // Iterate untyped to reject malformed deserialized maps rather than throwing.
        for (var entry : ((Map<?, ?>) supplied).entrySet()) {
            if (!(entry.getKey() instanceof Parameter p) ||
                (!c.required().contains(p) && !c.optional().contains(p)) || !p.accepts(entry.getValue()))
                return new Decision(Outcome.CLARIFICATION, null);
            values.put(p, entry.getValue());
        }
        if (!values.keySet().containsAll(c.required()))
            return new Decision(Outcome.CLARIFICATION, null);
        if ("system.treatment".equals(id) &&
            ((values.get(Parameter.TREATMENT_MODE) == TreatmentMode.ALIAS) != values.containsKey(Parameter.ALIAS)))
            return new Decision(Outcome.CLARIFICATION, null);
        // Commercial months are not calendar months. Do not infer equivalence here.
        if (values.containsKey(Parameter.DATE) && values.containsKey(Parameter.PERIOD))
            return new Decision(Outcome.CLARIFICATION, null);
        var plan = new Plan(c, values);
        if (!permitted(() -> policy.test(plan))) return denied();
        return new Decision(c.confirmation() == Confirmation.EXISTING_FLOW ?
            Outcome.CONFIRMATION_REQUIRED : Outcome.READY, plan);
    }
}
