package com.sena.meciccolombia.mediccolombia.web.controller.view;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.security.core.Authentication;
import com.sena.meciccolombia.mediccolombia.security.MyUserDetails;
@Controller
public class LegalViewController {
    @ModelAttribute("legalAutenticado")
    public boolean legalAutenticado(Authentication auth){
        return auth != null && auth.isAuthenticated() && auth.getPrincipal() instanceof MyUserDetails user && user.isEnabled();
    }
    @GetMapping("/privacidad") public String privacidad(){return "legal/privacidad";}
    @GetMapping("/terminos") public String terminos(){return "legal/terminos";}
    @GetMapping("/cookies") public String cookies(){return "legal/cookies";}
    @GetMapping("/reembolsos") public String reembolsos(){return "legal/reembolsos";}
}
