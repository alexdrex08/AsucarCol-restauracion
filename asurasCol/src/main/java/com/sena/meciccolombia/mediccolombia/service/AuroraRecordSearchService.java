package com.sena.meciccolombia.mediccolombia.service;

import java.util.List;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.sena.meciccolombia.mediccolombia.dao.ClienteDAO;
import com.sena.meciccolombia.mediccolombia.dao.RestauracionDAO;

/** Read-only projections matching the existing shared staff lists; no writes or entity serialization. */
@Service
public class AuroraRecordSearchService {
    private final RestauracionDAO restauraciones;
    private final ClienteDAO clientes;
    private static final int LIMIT = 10;
    public AuroraRecordSearchService(RestauracionDAO restauraciones, ClienteDAO clientes) {
        this.restauraciones = restauraciones;
        this.clientes = clientes;
    }
    public record Result(String destinationId, String id, String label, String detail) {}
    public record SearchResult(List<Result> results, boolean truncated) {}
    public static boolean valid(String kind, String q) {
        if (kind == null || q == null || q.length() > 80) return false;
        return switch (kind) {
            case "spv" -> q.matches("[0-9]{4,50}");
            case "documento" -> q.matches("[A-Za-z0-9][A-Za-z0-9.-]{2,39}");
            case "nombre" -> q.matches("[\\p{L}\\p{M}][\\p{L}\\p{M} .’'\\-]{2,79}") &&
                q.codePoints().filter(Character::isLetter).count() >= 3;
            default -> false;
        };
    }
    private static String mask(Object value) {
        String text = value == null ? "" : value.toString();
        return text.length() <= 4 ? "••••" : "••••" + text.substring(text.length()-4);
    }
    private static String safe(Object value) { return value == null ? "" : value.toString(); }
    @Transactional(readOnly = true)
    public SearchResult search(String kind, String raw) {
        String q = raw == null ? null : raw.strip();
        if (!valid(kind,q)) throw new IllegalArgumentException("Consulta inválida.");
        var page = PageRequest.of(0,LIMIT+1);
        List<Object[]> rows = switch(kind) {
            case "spv" -> q.length()==4 ? restauraciones.buscarSpvSufijo(q,page) : restauraciones.buscarSpvExacto(q,page);
            case "documento" -> clientes.buscarDocumentoGlobal(q,page);
            case "nombre" -> clientes.buscarNombreGlobal(q,page);
            default -> throw new IllegalArgumentException("Consulta inválida.");
        };
        boolean spv = "spv".equals(kind);
        return new SearchResult(rows.stream().limit(LIMIT).map(row -> new Result(
            spv ? "restauracion-detalle" : "cliente-detalle", safe(row[0]),
            safe(row[1]), spv ? safe(row[2]) : mask(row[2])
        )).toList(), rows.size()>LIMIT);
    }
}
