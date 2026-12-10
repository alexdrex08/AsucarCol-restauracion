package com.sena.meciccolombia.mediccolombia.web.controller.view;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.*;

@Controller
@RequestMapping("/auth")
public class AuthController {
    @GetMapping("/login")
    public String login(){return "auth/login";}
    @GetMapping("/register")
    public String register(){return "redirect:/usuarios/nuevo";}
    @GetMapping("/recuperar")
    public String recuperar(){return "auth/recuperar-contrasena";}
    @GetMapping("/cambiar")
    public String cambiar(){return "redirect:/configuracion/perfil";}
}
