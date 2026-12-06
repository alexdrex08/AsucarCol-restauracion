package com.sena.meciccolombia.mediccolombia.web.controller.view;

import com.sena.meciccolombia.mediccolombia.security.MyUserDetails;
import com.sena.meciccolombia.mediccolombia.service.ConfiguracionUsuarioService;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;
import org.springframework.ui.Model;
import lombok.RequiredArgsConstructor;

@Controller
@RequiredArgsConstructor
@RequestMapping("/configuracion/cristal-sense")
public class CristalSenseController {
    public static final String CLAVE="aurora_cristal_sense";
    public static final int DEFAULT=50;
    private final ConfiguracionUsuarioService preferencias;

    public static int normalizar(String valor){
        try { int n=Integer.parseInt(valor); return n>=0&&n<=100?n:DEFAULT; }
        catch(NumberFormatException e){return DEFAULT;}
    }
    @GetMapping
    public String interfaz(Model model,Authentication auth){
        var user=(MyUserDetails)auth.getPrincipal();
        model.addAttribute("cristalSense",normalizar(preferencias.obtenerPreferenciaUsuario(user.getId(),CLAVE,"50")));
        model.addAttribute("vistaActiva","configuracion-perfil");
        return "configuracion/cristal-sense";
    }
    @PostMapping
    public String guardar(@RequestParam("nivel") int nivel,Authentication auth,RedirectAttributes flash){
        if(nivel<0||nivel>100){
            flash.addFlashAttribute("error","El nivel debe estar entre 0 y 100.");
            return "redirect:/configuracion/cristal-sense";
        }
        var user=(MyUserDetails)auth.getPrincipal();
        try{
            preferencias.guardarPreferenciaUsuario(user.getId(),CLAVE,Integer.toString(nivel));
            flash.addFlashAttribute("mensaje","Preferencia de Aurora Cristal Sense guardada.");
        }catch(RuntimeException e){
            flash.addFlashAttribute("error","No se pudo guardar la preferencia. Inténtalo nuevamente.");
        }
        return "redirect:/configuracion/cristal-sense";
    }

    public static final String WORKSPACE="aurora_workspace";
    @PostMapping("/workspace")
    public String workspace(@RequestParam(name="activo",defaultValue="false") boolean activo,Authentication auth,RedirectAttributes flash){
        var user=(MyUserDetails)auth.getPrincipal();
        try{
            preferencias.guardarPreferenciaUsuario(user.getId(),WORKSPACE,Boolean.toString(activo));
            flash.addFlashAttribute("mensaje",activo?"Aurora Workspace experimental activado.":"Aurora Workspace desactivado.");
        }catch(RuntimeException e){flash.addFlashAttribute("error","No se pudo guardar la preferencia de Workspace.");}
        return "redirect:/configuracion/cristal-sense";
    }
}
