package com.sena.meciccolombia.mediccolombia.security;

import java.nio.charset.StandardCharsets;

/** Shared validation for NEW passwords only; existing hashes remain usable. */
public final class PoliticaContrasena {
    public static final String MENSAJE = "La nueva contraseña debe tener al menos 12 caracteres y no superar 72 bytes UTF-8.";
    private PoliticaContrasena() {}
    public static boolean valida(String clave) {
        return clave != null && !clave.isBlank()
                && clave.codePointCount(0, clave.length()) >= 12
                && clave.getBytes(StandardCharsets.UTF_8).length <= 72;
    }
    public static void exigir(String clave) {
        if (!valida(clave)) throw new IllegalArgumentException(MENSAJE);
    }
}
