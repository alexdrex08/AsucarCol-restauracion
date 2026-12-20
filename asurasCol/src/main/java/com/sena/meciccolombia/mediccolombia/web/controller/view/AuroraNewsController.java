package com.sena.meciccolombia.mediccolombia.web.controller.view;

import com.sena.meciccolombia.mediccolombia.security.MyUserDetails;
import com.sena.meciccolombia.mediccolombia.service.ConfiguracionSistemaService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;

@Controller
@RequestMapping("/novedades")
public class AuroraNewsController {
    private final ConfiguracionSistemaService configuracion;
    private final boolean beta;

    public AuroraNewsController(ConfiguracionSistemaService configuracion,
            @Value("${app.aurora.glass-beta:false}") boolean beta) {
        this.configuracion = configuracion;
        this.beta = beta;
    }

    private MyUserDetails usuario(Authentication auth) {
        if (!beta) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        if (auth == null || !auth.isAuthenticated() || !(auth.getPrincipal() instanceof MyUserDetails u))
            throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        return u;
    }

    @GetMapping
    public String ver(Model model, Authentication auth) {
        boolean admin = "ADMIN".equals(usuario(auth).getRol());
        model.addAttribute("newsAdmin", admin);
        if (admin) {
            try {
                String valor = configuracion.obtenerValor("NOVEDADES_AL_INICIAR");
                model.addAttribute("newsAutomatic", valor == null || "true".equalsIgnoreCase(valor.trim()));
                model.addAttribute("newsPreferenceAvailable", true);
            } catch (RuntimeException ex) {
                model.addAttribute("newsPreferenceAvailable", false);
            }
        }
        return "novedades/index";
    }

    @PostMapping("/preferencia")
    public String guardar(@RequestParam("activo") String activo, Authentication auth, RedirectAttributes flash) {
        if (!"ADMIN".equals(usuario(auth).getRol())) throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        if (!"true".equals(activo) && !"false".equals(activo))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        try {
            configuracion.guardarNovedades(Boolean.parseBoolean(activo));
            flash.addFlashAttribute("mensaje", "Preferencia global de novedades guardada.");
        } catch (RuntimeException ex) {
            flash.addFlashAttribute("error", "No se pudo guardar la preferencia. Inténtalo de nuevo.");
        }
        return "redirect:/novedades";
    }
}
