package com.sena.meciccolombia.mediccolombia.security;

import java.io.IOException;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.Authentication;
import org.springframework.security.web.authentication.AuthenticationSuccessHandler;
import org.springframework.stereotype.Component;

import com.sena.meciccolombia.mediccolombia.service.ConfiguracionSistemaService;

import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

@Component
public class NovedadesAuthenticationSuccessHandler implements AuthenticationSuccessHandler {

    @Autowired
    private ConfiguracionSistemaService configuracionService;

    public static final String TRANSITION_HEADER = "X-Asuras-Login";
    public static final String TRANSITION_SESSION = "aurora.login.transition";
    public static boolean transitionRequested(HttpServletRequest request) {
        return "transition-v1".equals(request.getHeader(TRANSITION_HEADER));
    }

    @Override
    public void onAuthenticationSuccess(HttpServletRequest request, HttpServletResponse response,
            Authentication authentication) throws IOException, ServletException {

        request.getSession().removeAttribute("aurora.continuity.scope");
        request.getSession().removeAttribute("aurora.continuity.scope.owner");
        request.getSession().removeAttribute("com.sena.meciccolombia.mediccolombia.web.controller.view.AzoeController.tratoDiferido");
        request.getSession().removeAttribute("com.sena.meciccolombia.mediccolombia.web.controller.view.AzoeController.conversation");
        request.getSession().removeAttribute("com.sena.meciccolombia.mediccolombia.web.controller.view.AzoeController.conversation.owner");
        request.getSession().removeAttribute("novedadesMostrar");
        boolean activo = false;
        try {
            String valor = configuracionService.obtenerValor("NOVEDADES_AL_INICIAR");
            activo = valor == null || "true".equalsIgnoreCase(valor.trim());
        } catch (RuntimeException e) {
            // An unavailable preference must never prevent an authenticated login.
        }

        if (activo) {
            request.getSession().setAttribute("novedadesMostrar", true);
        }

        request.getSession().removeAttribute(TRANSITION_SESSION);
        if (transitionRequested(request)) {
            request.getSession().setAttribute(TRANSITION_SESSION, true);
            response.setHeader("Cache-Control", "no-store");
            response.setHeader(TRANSITION_HEADER, "accepted");
            response.setStatus(HttpServletResponse.SC_NO_CONTENT);
        } else {
            response.sendRedirect(request.getContextPath() + "/principal");
        }
    }
}
