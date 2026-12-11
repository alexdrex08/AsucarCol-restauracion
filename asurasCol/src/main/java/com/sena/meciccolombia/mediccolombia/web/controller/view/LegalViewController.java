package com.sena.meciccolombia.mediccolombia.web.controller.view;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
@Controller
public class LegalViewController {
    @GetMapping("/privacidad") public String privacidad(){return "legal/privacidad";}
    @GetMapping("/terminos") public String terminos(){return "legal/terminos";}
    @GetMapping("/cookies") public String cookies(){return "legal/cookies";}
    @GetMapping("/reembolsos") public String reembolsos(){return "legal/reembolsos";}
}
