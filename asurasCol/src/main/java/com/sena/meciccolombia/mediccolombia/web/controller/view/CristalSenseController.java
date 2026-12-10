package com.sena.meciccolombia.mediccolombia.web.controller.view;

import com.sena.meciccolombia.mediccolombia.security.MyUserDetails;
import com.sena.meciccolombia.mediccolombia.service.ConfiguracionUsuarioService;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;
import org.springframework.ui.Model;
import lombok.RequiredArgsConstructor;
import java.util.Map;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.http.ResponseEntity;
import org.springframework.http.CacheControl;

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
        model.addAttribute("auroraWorkspace","true".equals(preferencias.obtenerPreferenciaUsuario(user.getId(),WORKSPACE,"false")));
        model.addAttribute("temaAurora",temaValido(preferencias.obtenerPreferenciaUsuario(user.getId(),"tema","claro")));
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

    public static String temaValido(String tema){return "oscuro".equals(tema)?"oscuro":"claro";}

    @PostMapping("/personalizar")
    public String personalizar(@RequestParam("nivel") int nivel,
                                @RequestParam(name="activo",defaultValue="false") boolean activo,
                                @RequestParam("tema") String tema,Authentication auth,RedirectAttributes flash){
        if(nivel<0||nivel>100||!("claro".equals(tema)||"oscuro".equals(tema))){
            flash.addFlashAttribute("error","Revisa las preferencias seleccionadas.");
            return "redirect:/configuracion/cristal-sense";
        }
        var user=(MyUserDetails)auth.getPrincipal();
        try{
            preferencias.guardarTodasLasPreferencias(user.getId(),Map.of(CLAVE,Integer.toString(nivel),WORKSPACE,Boolean.toString(activo),"tema",tema));
            flash.addFlashAttribute("mensaje","Tu personalización de Aurora Glass se guardó correctamente.");
        }catch(RuntimeException e){flash.addFlashAttribute("error","No se pudo guardar tu personalización. Inténtalo nuevamente.");}
        return "redirect:/configuracion/cristal-sense";
    }

    // Token de la cadena protegida, para el atajo de tema desde cualquier página autenticada.
    @GetMapping("/tema")
    @ResponseBody
    public ResponseEntity<Map<String,String>> tokenTema(CsrfToken csrf){
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(Map.of("token",csrf.getToken(),"header",csrf.getHeaderName()));
    }

    @PostMapping("/tema")
    @ResponseBody
    public ResponseEntity<Void> guardarTema(@RequestBody Map<String,String> body,Authentication auth){
        String tema=body.get("valor");
        if(!"claro".equals(tema)&&!"oscuro".equals(tema))return ResponseEntity.badRequest().build();
        var user=(MyUserDetails)auth.getPrincipal();
        try{preferencias.guardarPreferenciaUsuario(user.getId(),"tema",tema);return ResponseEntity.noContent().build();}
        catch(RuntimeException e){return ResponseEntity.internalServerError().build();}
    }
}
