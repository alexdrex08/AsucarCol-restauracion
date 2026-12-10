package com.sena.meciccolombia.mediccolombia.web.controller.view;

import com.sena.meciccolombia.mediccolombia.dao.UsuarioDAO;
import com.sena.meciccolombia.mediccolombia.security.MyUserDetails;
import com.sena.meciccolombia.mediccolombia.security.PoliticaContrasena;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;
import org.springframework.transaction.annotation.Transactional;
import lombok.RequiredArgsConstructor;

@Controller
@RequiredArgsConstructor
@RequestMapping("/usuarios")
public class RestablecerContrasenaController {
    private final UsuarioDAO usuarios;
    private final PasswordEncoder encoder;
    @PostMapping("/{id}/restablecer-contrasena")
    @Transactional
    public String reset(@PathVariable Long id,@RequestParam String contrasenaAdmin,
        @RequestParam String nuevaContrasena,@RequestParam String confirmarContrasena,
        @RequestParam(defaultValue="false") boolean identidadVerificada,
        Authentication auth,RedirectAttributes flash){
        if(auth==null||!(auth.getPrincipal() instanceof MyUserDetails principal)||!"ADMIN".equals(principal.getRol()))
            throw new org.springframework.security.access.AccessDeniedException("Acceso denegado");
        var admin=usuarios.findById(principal.getId()).orElse(null);
        if(admin==null||!"ADMIN".equals(admin.getRol())||Boolean.FALSE.equals(admin.getActivo()))
            throw new org.springframework.security.access.AccessDeniedException("Acceso denegado");
        String ruta="redirect:/usuarios/"+id;
        // Incorrect confirmation password is a form validation error, not a privilege grant.
        if(!encoder.matches(contrasenaAdmin,admin.getContrasena())){
            flash.addFlashAttribute("error","La contraseña de administrador es incorrecta. No se ha modificado la contraseña del usuario.");
            return ruta;
        }
        if(principal.getId().equals(id)||!identidadVerificada||!PoliticaContrasena.valida(nuevaContrasena)||!nuevaContrasena.equals(confirmarContrasena)){
            flash.addFlashAttribute("error","Verifica la identidad y las contraseñas. Usa entre 12 caracteres y 72 bytes, y cambia tu propia contraseña desde configuración.");
            return ruta;
        }
        var usuario=usuarios.findById(id).orElse(null);
        if(usuario==null){flash.addFlashAttribute("error","No se pudo restablecer la contraseña.");return "redirect:/usuarios";}
        usuario.setContrasena(encoder.encode(nuevaContrasena));usuarios.save(usuario);
        flash.addFlashAttribute("mensaje","Contraseña restablecida. Entrégala al usuario por un canal seguro.");
        return ruta;
    }
}
