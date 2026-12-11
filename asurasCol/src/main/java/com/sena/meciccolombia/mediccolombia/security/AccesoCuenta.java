package com.sena.meciccolombia.mediccolombia.security;

import java.util.Objects;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;

/** Account-private data: do not query a foreign account before checking access. */
public final class AccesoCuenta {
    private AccesoCuenta() {}
    private static MyUserDetails titular(Authentication auth) {
        if (auth == null || !auth.isAuthenticated() || !(auth.getPrincipal() instanceof MyUserDetails user)
                || user.getId() == null || !user.isEnabled())
            throw new AccessDeniedException("Acceso denegado");
        return user;
    }
    /** A commercial operation is attributed to its actual authenticated actor. */
    public static Long operador(Authentication auth, Long declarado) {
        Long id = titular(auth).getId();
        if (declarado != null && !Objects.equals(id, declarado))
            throw new AccessDeniedException("El responsable debe coincidir con la sesión.");
        return id;
    }
    public static void administrador(Authentication auth) {
        if (!"ADMIN".equals(titular(auth).getRol())) throw new AccessDeniedException("Acceso denegado");
    }
    public static void propiaOAdmin(Authentication auth, Long id) {
        var user = titular(auth);
        if (id == null || (!Objects.equals(user.getId(), id) && !"ADMIN".equals(user.getRol())))
            throw new AccessDeniedException("Acceso denegado");
    }
    public static void propia(Authentication auth, Long id) {
        if (id == null || !Objects.equals(titular(auth).getId(), id))
            throw new AccessDeniedException("Acceso denegado");
    }
}
