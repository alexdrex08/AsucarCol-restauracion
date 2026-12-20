package com.sena.meciccolombia.mediccolombia.web.controller.advice;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.ControllerAdvice;
import org.springframework.web.bind.annotation.ModelAttribute;
import lombok.extern.slf4j.Slf4j;

import com.sena.meciccolombia.mediccolombia.service.ConfiguracionSistemaService;

import jakarta.servlet.http.HttpSession;

@Slf4j
@ControllerAdvice(basePackages = "com.sena.meciccolombia.mediccolombia.web.controller")
public class GlobalModelAttributes {

    @Autowired
    private ConfiguracionSistemaService configuracionService;

    @Autowired
    private com.sena.meciccolombia.mediccolombia.service.ConfiguracionUsuarioService preferenciasUsuario;

    // The persistent shell must render the same menu for the same authenticated account,
    // independently of any controller-specific "esAdmin" attribute.
    @ModelAttribute("auroraShellAdmin")
    public boolean auroraShellAdmin() {
        var auth=org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication();
        return auth!=null && auth.isAuthenticated()
            && auth.getPrincipal() instanceof com.sena.meciccolombia.mediccolombia.security.MyUserDetails user
            && "ADMIN".equals(user.getRol());
    }

    // Non-secret namespace, distinct from the HTTP session ID.
    @ModelAttribute("auroraContinuityScope")
    public String auroraContinuityScope(HttpSession session){
        var auth=org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication();
        if(auth==null||!(auth.getPrincipal() instanceof com.sena.meciccolombia.mediccolombia.security.MyUserDetails u))return null;
        synchronized(session){
            String key="aurora.continuity.scope";
            String owner=u.getId()+":"+u.getRol();
            if(!owner.equals(session.getAttribute(key+".owner"))||!(session.getAttribute(key) instanceof String)){
                session.setAttribute(key,java.util.UUID.randomUUID().toString());
                session.setAttribute(key+".owner",owner);
            }
            return (String)session.getAttribute(key);
        }
    }

    @ModelAttribute("temaAurora")
    public String temaAurora(){
        var auth=org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication();
        if(auth==null||!(auth.getPrincipal() instanceof com.sena.meciccolombia.mediccolombia.security.MyUserDetails user))return null;
        try{return com.sena.meciccolombia.mediccolombia.web.controller.view.CristalSenseController.temaValido(preferenciasUsuario.obtenerPreferenciaUsuario(user.getId(),"tema","claro"));}
        catch(RuntimeException e){return null;}
    }

    @ModelAttribute("auroraWorkspace")
    public boolean auroraWorkspace(){
        var auth=org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication();
        if(auth==null||!(auth.getPrincipal() instanceof com.sena.meciccolombia.mediccolombia.security.MyUserDetails user))return false;
        try{return "true".equals(preferenciasUsuario.obtenerPreferenciaUsuario(user.getId(),"aurora_workspace","false"));}
        catch(RuntimeException e){return false;}
    }

    @ModelAttribute("auroraCristalSense")
    public int auroraCristalSense() {
        var auth=org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication();
        if(auth==null||!(auth.getPrincipal() instanceof com.sena.meciccolombia.mediccolombia.security.MyUserDetails user))return 50;
        try{return com.sena.meciccolombia.mediccolombia.web.controller.view.CristalSenseController.normalizar(preferenciasUsuario.obtenerPreferenciaUsuario(user.getId(),"aurora_cristal_sense","50"));}
        catch(RuntimeException e){return 50;}
    }

    @Value("${app.aurora.glass-beta:false}")
    private boolean auroraGlassBetaEnabled;

    @ModelAttribute("auroraGlassBeta")
    public boolean auroraGlassBeta() {
        var auth=org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication();
        return auroraGlassBetaEnabled && auth!=null && auth.isAuthenticated()
            && auth.getPrincipal() instanceof com.sena.meciccolombia.mediccolombia.security.MyUserDetails;
    }

    @Value("${app.version:3.3.1}")
    private String appVersionProperty;

    @ModelAttribute("nombreEmpresa")
    public String nombreEmpresa() {
        return leer("nombre_empresa", "Asuras Col");
    }

    @ModelAttribute("nombreSistema")
    public String nombreSistema() {
        return leer("nombre_sistema", "Asuras Col");
    }

    @ModelAttribute("sloganEmpresa")
    public String sloganEmpresa() {
        return leer("slogan_empresa", "Control y confianza en cada registro");
    }

    @ModelAttribute("versionSistema")
    public String versionSistema() {
        return leer("version_sistema", "1.0.0");
    }

    @ModelAttribute("itemsPorPagina")
    public int itemsPorPagina() {
        return leerInt("items_por_pagina", 5);
    }

    @ModelAttribute("filasDashboard")
    public int filasDashboard() {
        return leerInt("filas_dashboard", 5);
    }

    // ── Novedades / versión de la app ────────────────────────────────

    @Value("${app.azoe.version:1.0.1}")
    private String azoeVersionProperty;

    @ModelAttribute("azoeVersion")
    public String azoeVersion() {
        return azoeVersionProperty;
    }

    @ModelAttribute("appVersion")
    public String appVersion() {
        return appVersionProperty;
    }

    @ModelAttribute("mostrarNovedadesAhora")
    public boolean mostrarNovedadesAhora(HttpSession session, jakarta.servlet.http.HttpServletRequest request) {
        if (auroraGlassBetaEnabled) {
            // Only the actual login landing document can consume this one-shot flag.
            if (!auroraGlassBeta() || !"GET".equals(request.getMethod())
                || ! (request.getContextPath() + "/principal").equals(request.getRequestURI())) return false;
            String destination = request.getHeader("Sec-Fetch-Dest");
            if (destination != null && !"document".equals(destination)) return false;
            if (request.getHeader("Sec-Purpose") != null || request.getHeader("Purpose") != null) return false;
        }
        synchronized (session) {
            if (Boolean.TRUE.equals(session.getAttribute("novedadesMostrar"))) {
                session.removeAttribute("novedadesMostrar");
                return true;
            }
            return false;
        }
    }

    // ── helpers privados ──────────────────────────────────────────────

    private String leer(String clave, String fallback) {
        try {
            String valor = configuracionService.obtenerValor(clave);
            return (valor != null && !valor.isBlank()) ? valor.trim() : fallback;
        } catch (Exception e) {
            return fallback;
        }
    }

    private int leerInt(String clave, int fallback) {
        try {
            String valor = configuracionService.obtenerValor(clave);
            return (valor != null && !valor.isBlank()) ? Integer.parseInt(valor.trim()) : fallback;
        } catch (Exception e) {
            return fallback;
        }
    }
}
