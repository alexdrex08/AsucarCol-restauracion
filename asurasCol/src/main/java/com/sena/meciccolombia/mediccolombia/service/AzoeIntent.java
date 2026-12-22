package com.sena.meciccolombia.mediccolombia.service;

import java.text.Normalizer;
import java.util.*;
import java.util.regex.Pattern;

/** Bounded read grammar; never rewrites arbitrary text or a write instruction. */
final class AzoeIntent {
    private AzoeIntent() {}
    enum Kind { CLIENT_NAME, CLIENT_RESTORATIONS, CLIENT_COUNT, SPV, DOCUMENT, INVALID_IDENTIFIER, CLARIFY_NAME }
    record Read(Kind kind, String value) {
        // Don't emit personal input in diagnostic output.
        @Override public String toString() { return "Read[" + kind + "]"; }
    }

    private static final String VERB = "(?:busca(?:r|me)?|consulta(?:r|me)?|localiza(?:r|me)?|ubica(?:r|me)?|muestra(?:me)?|ver|quiero ver|dime)";
    private static final String LOCATE = "(?:ubica(?:r|me)?|localiza(?:r|me)?)";
    private static final Pattern LOCATION = Pattern.compile("^" + LOCATE + " (?:a )?(.+)$");
    private static final String LOOK = "(?:" + VERB + " )?";
    private static final Pattern IDENTIFIER = Pattern.compile("^" + LOOK + "(?:(?:el|la) )?(spv|psv|documento|cedula|identificacion)(?: (?:numero|nro|por))?[: ]+(.+)$");
    private static final Pattern CLIENT = Pattern.compile("^(?:" + VERB + " (?:a )?)?(?:(?:el|la|al) )?cliente(?: (?:llamad[oa]|de nombre|por nombre))?[: ]+(.+)$");
    private static final Pattern RESTORATIONS = Pattern.compile("^(?:(cuantas|cuantos|cantidad de|total de) |" + VERB + " " + ")?(?:las )?restauraciones(?: (?:del cliente|de la cliente|de|del))?[: ]+(.+)$");
    private static final Pattern DATE_LIKE_ID = Pattern.compile("\\b(?:spv|psv|restauracion(?: con)?(?: numero)?)[: ]+([0-9]+[./-][0-9]+(?:[./-][0-9]+)?)");
    private static final Pattern NAME = Pattern.compile("[\\p{L}][\\p{L}\\p{M}.'’ -]{1,79}");
    private static final String FILTER = "(?:hoy|ayer|anteayer|manana|esta semana|este mes|este ano|semana pasada|mes pasado|ano pasado|ultimos dias|todas|todos(?: los usuarios)?|todo el historico|mias|mis|la semana|el mes|el ano|la tienda|pendientes|recientes|mas reciente|ultima registrada|ultima creada|ultimo registro|en .+|con .+|sin .+|tienda|garantia|borrador|entregad[oa]s?|finalizad[oa]s?|abandonad[oa]s?|devuelt[oa]s?|taller|validacion|este cliente|esta cliente|ese cliente|esa cliente|cliente|clientes|sus|de todos|del sistema|por estado|por tipo|que .+|he .+|registradas.*|creadas.*|subidas.*)";
    private static final Pattern NON_NAME = Pattern.compile("\\b(?:hoy|ayer|anteayer|manana|semana|mes|ano|fecha|estado|historial|tienda|garantia|borrador|entregad[oa]s?|pendientes|total|cantidad|cuantos|cuantas|cambia\\w*|actualiza\\w*|modifica\\w*|elimina\\w*|borra\\w*|registra\\w*|guarda\\w*|observacion\\w*|comentario\\w*|spv|psv|documento|cedula|identificacion|correo|telefono|marcaciones|ventana\\w*|workspace|dock|por favor)\\b");

    static String fold(String value) {
        return Normalizer.normalize(value.toLowerCase(Locale.ROOT), Normalizer.Form.NFD)
            .replaceAll("\\p{M}+", "").replace('’','\'').replaceAll("\\s+", " ").strip();
    }

    // Hypothesis only: a bare word is not a verified name. No external name list.
    static String possibleName(String original) {
        if (original == null || original.length() > 90 ||
            original.codePoints().anyMatch(Character::isISOControl)) return null;
        String n = fold(original).replaceFirst("^[¿¡]+", "").replaceFirst("[?!.]+$", "").strip();
        var locationCommand = LOCATION.matcher(n);
        boolean location = locationCommand.matches();
        String value = location ? locationCommand.group(1).strip() : n;
        if (!location && value.contains(" ")) return null;
        if (value.matches(FILTER) || value.matches("(?:hola|adios|buenas|gracias|listo|perfecto|genial|bien|mal|ayuda|si|no|confirmar|confirmo|cancelar|cancela|buscar|busca|consulta|consultar|localiza|ubica|abre|abrir|vamos|inicio|home|dashboard|clientes|restauracion|restauraciones|reportes|perfil|configuracion|usuarios|alertas|entregas|ventas|presupuesto|detalle|informacion|historial|siguiente|anterior|primera|primero|segunda|segundo|tercera|tercero|cuarta|cuarto|quinta|quinto|sexta|sexto|septima|septimo|octava|octavo|novena|noveno|decima|decimo|uno|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|tiene|cuantas|cuantos|cuando|donde|quien|como|que|cual|otro|documentos|fecha|guias|observaciones|contacto|azoe|aurora|exportaciones|resumen|tarifas|muestrame|ver|cerrar|cierra|minimiza|maximiza|restaura|continuar|continua|opciones)")) return null;
        if (value.matches(".*(?:^| )(?:cliente|clientes|restauracion|restauraciones|abre|abrir|busca|buscar|consulta|consultar|quiero|necesito|puedes|dime|ver|muestra|todos|todas|el|la|los|las)(?: |$).*")) return null;
        return name(value, Kind.CLIENT_NAME).kind() == Kind.CLIENT_NAME ? value : null;
    }

    static String incomplete(String original) {
        String n = fold(original).replaceFirst("^[¿¡]+", "").replaceFirst("[?!.]+$", "").strip();
        if (n.matches("(?:" + LOCATE + "(?: a)?|busca|buscar|consulta|consultar|muestra|muestrame|ver)"))
            return "¿Qué quieres consultar? Indica un cliente, SPV o documento.";
        if (n.matches("(?:cliente|buscar cliente|" + LOCATE + " (?:a )?(?:(?:el|la|al) )?cliente|consulta cliente|restauraciones (?:de|del|del cliente)|cuantas restauraciones (?:de|del|del cliente))"))
            return "¿De qué cliente? Escribe su nombre o apellido, o indica su documento.";
        if (n.matches("(?:abre|abrir|vamos a|vamos al|ir a|ir al|llevame a|navega a)"))
            return "¿A qué apartado quieres ir o qué ventana quieres abrir?";
        return null;
    }

    /** Explicit references to an already selected customer are not name searches. */
    static boolean clientCountFollowup(String original) {
        if (original == null || original.length() > 1200) return false;
        String n = fold(original).replaceFirst("^[¿¡]+", "").replaceFirst("[?!.]+$", "").strip();
        return n.matches("(?:y )?(?:cuantas|cuantos|cantidad de|total de) restauraciones (?:tiene(?: (?:el|la|este|esta|ese|esa|dicho|dicha) cliente)?|de (?:este|esta|ese|esa|dicho|dicha) cliente|del cliente|de la cliente)");
    }

    static Read classify(String original, boolean awaitingName) {
        if (original == null || original.isBlank() || original.length() > 1200 ||
            original.codePoints().anyMatch(Character::isISOControl)) return null;
        String n = fold(original).replaceFirst("^[¿¡]+", "").replaceFirst("[?!.]+$", "").strip();
        if (clientCountFollowup(original)) return null;
        // Keep punctuation inside identifiers: a date is not an SPV.
        if (n.matches("^(?:cambia\\w*|actualiza\\w*|modifica\\w*|registra\\w*|guarda\\w*|elimina\\w*|borra\\w*|pasa\\w*)\\b.*")) return null;
        var dateLike = DATE_LIKE_ID.matcher(n);
        if (dateLike.find()) return new Read(Kind.INVALID_IDENTIFIER, dateLike.group(1));
        var id = IDENTIFIER.matcher(n);
        if (id.matches()) {
            String value = id.group(2).strip();
            // Compound commands belong to the legacy parser, not this read-only one.
            if (value.matches(".*(?:, | y | entonces ).*") || value.matches("[0-9]+ [a-z].*")) return null;
            boolean spv = id.group(1).equals("spv") || id.group(1).equals("psv");
            boolean valid = (spv ? AzoeCapabilityCatalog.Parameter.SPV : AzoeCapabilityCatalog.Parameter.DOCUMENT).accepts(value);
            return new Read(valid ? (spv ? Kind.SPV : Kind.DOCUMENT) : Kind.INVALID_IDENTIFIER, value);
        }
        if (n.equals("buscar cliente por nombre") || n.equals("cliente por nombre")) return null;
        var r = RESTORATIONS.matcher(n);
        if (r.matches()) {
            String value = r.group(2).strip();
            if (value.matches(FILTER) || value.matches("[0-9].*") || value.matches("(?:spv|psv|documento|cedula) .*")) return null;
            return name(value, r.group(1)==null ? Kind.CLIENT_RESTORATIONS : Kind.CLIENT_COUNT);
        }
        var c = CLIENT.matcher(n);
        if (c.matches()) {
            String value = c.group(1).strip();
            if (value.matches("[0-9].*") || value.matches("(?:documento|cedula|identificacion) .*") || value.matches(FILTER)) return null;
            return name(value, Kind.CLIENT_NAME);
        }
        // A new location command is not a literal name even while answering a prior name prompt.
        if (LOCATION.matcher(n).matches() && possibleName(n) != null) return null;
        if (awaitingName && !n.matches(FILTER) && NAME.matcher(n).matches())
            return name(n, Kind.CLIENT_NAME);
        return null;
    }

    private static Read name(String value, Kind kind) {
        if (!AzoeCapabilityCatalog.Parameter.NAME.accepts(value) || !NAME.matcher(value).matches() || value.codePoints().filter(Character::isLetter).count() < 3 ||
            NON_NAME.matcher(value).find() || value.matches(".* [yo] .*"))
            return new Read(Kind.CLARIFY_NAME, "");
        return new Read(kind, value);
    }

    /** Ordered token prefix matching, accents ignored, no fuzzy identity substitution. */
    static boolean matchesName(String fragment, String registered) {
        if (fragment == null || registered == null) return false;
        String[] query = fold(fragment).split("[ .'-]+"), actual = fold(registered).split("[ .'-]+");
        if (query.length == 0 || Arrays.stream(query).allMatch(String::isBlank)) return false;
        int from = 0;
        for (String part : query) {
            if (part.isBlank()) return false;
            boolean matched = false;
            while (from < actual.length) {
                String candidate = actual[from++];
                if (candidate.equals(part) || part.length() >= 3 && candidate.startsWith(part)) {
                    matched = true; break;
                }
            }
            if (!matched) return false;
        }
        return true;
    }
}
