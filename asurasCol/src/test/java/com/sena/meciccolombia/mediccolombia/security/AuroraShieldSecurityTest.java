package com.sena.meciccolombia.mediccolombia.security;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Import;
import com.sena.meciccolombia.mediccolombia.service.ConfiguracionSistemaService;
import org.springframework.mock.web.MockServletContext;
import org.springframework.web.context.support.AnnotationConfigWebApplicationContext;
import org.springframework.web.servlet.config.annotation.EnableWebMvc;
import org.springframework.web.bind.annotation.*;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import static org.mockito.Mockito.mock;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class AuroraShieldSecurityTest {
    private AnnotationConfigWebApplicationContext context;
    private MockMvc mvc;
    @org.junit.jupiter.api.io.TempDir java.nio.file.Path uploads;
    private static final String FOTO = "/uploads/perfil/fixture.png";
    private static final byte[] PNG = java.util.Base64.getDecoder().decode(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jR1sAAAAASUVORK5CYII=");
    private final com.sena.meciccolombia.mediccolombia.dao.UsuarioDAO cuentas =
        mock(com.sena.meciccolombia.mediccolombia.dao.UsuarioDAO.class);
    private final com.sena.meciccolombia.mediccolombia.dao.FotoRestauracionDAO fotos =
        mock(com.sena.meciccolombia.mediccolombia.dao.FotoRestauracionDAO.class);
    @Configuration
    @EnableWebMvc
    @Import({SecurityConfig.class,MarcacionSecurityConfig.class,NovedadesAuthenticationSuccessHandler.class,WebConfig.class,Endpoints.class})
    static class Config {
        // The actual security chains and authentication success handler are imported.
    }
    // Test-only endpoints: exercise real filters without database mutations.
    @RestController
    static class Endpoints {
        @GetMapping("/novedades") String news(){return "ok";}
        @PostMapping("/novedades/preferencia") String newsPreference(){return "ok";}
        @GetMapping("/api/aurora/layouts") String layoutRead(){return "ok";}
        @PutMapping("/api/aurora/layouts/home-workspace") String layoutSave(){return "ok";}
        @PostMapping("/api/aurora/layouts/reset") String layoutReset(){return "ok";}
        @PostMapping("/api/restauraciones/crear") String restauracion(){return "ok";}
        @DeleteMapping("/api/usuario/{id}/foto") String foto(){return "ok";}
        @PutMapping("/api/usuarios/{id}") String usuario(){return "ok";}
        @PostMapping("/debug/generar-alertas") String debug(){return "ok";}
        @PostMapping("/azoe") String azoe(){return "ok";}
        @PostMapping("/marcaciones/presupuesto") String presupuesto(){return "ok";}
        @PostMapping("/legacy-probe") String legacy(){return "ok";}
        @PostMapping("/api/alertas/generar-alerta") String alerta(){return "ok";}
        @PostMapping("/clientes/{id}/eliminar") String eliminarCliente(){return "ok";}
        @PostMapping("/usuarios/{id}/restablecer-contrasena") String reset(){return "ok";}
        @PostMapping("/api/ventas") String venta(){return "ok";}
        @GetMapping({"/privacidad","/terminos","/cookies","/reembolsos"}) String legal(){return "ok";}
        @PostMapping("/contacto") String contacto(){return "must not execute";}
        @RequestMapping(value={"/api/categorias","/api/tipo_movimientos","/api/estado_pedidos","/api/tipo_correos","/api/tipo_direccions","/api/tipo_telefonos","/api/tipo_proyeccions",
            "/api/categorias/1","/api/tipo_movimientos/1","/api/estado_pedidos/1","/api/tipo_correos/1","/api/tipo_direccions/1","/api/tipo_telefonos/1","/api/tipo_proyeccions/1"},
            method={RequestMethod.GET,RequestMethod.POST,RequestMethod.PUT,RequestMethod.PATCH,RequestMethod.DELETE})
        String catalogo(){return "ok";}
    }
    @BeforeEach void setup() throws java.io.IOException {
        context=new AnnotationConfigWebApplicationContext();
        context.setServletContext(new MockServletContext());
        var directorio = java.nio.file.Files.createDirectories(uploads.resolve("archivos de prueba"));
        var perfil = java.nio.file.Files.createDirectories(directorio.resolve("perfil"));
        var restauracion = java.nio.file.Files.createDirectories(directorio.resolve("restauracion"));
        java.nio.file.Files.write(perfil.resolve("fixture.png"), PNG);
        java.nio.file.Files.write(perfil.resolve("huerfana.png"), PNG);
        java.nio.file.Files.write(restauracion.resolve("fixture.png"), PNG);
        java.nio.file.Files.writeString(directorio.resolve("fixture.txt"),"fixture sin datos personales");
        org.mockito.Mockito.when(cuentas.existsByFotoPerfil(FOTO)).thenReturn(true);
        org.mockito.Mockito.when(fotos.existsByUrlFoto("/uploads/restauracion/fixture.png")).thenReturn(true);
        // A literal MapPropertySource avoids Properties.load interpreting Windows
        // backslashes as escapes. Preserve spaces and the native path exactly.
        String ruta = directorio.toAbsolutePath().toString();
        context.getEnvironment().getPropertySources().addFirst(
            new org.springframework.core.env.MapPropertySource("uploadsPrueba",
                java.util.Map.of("app.upload.dir", ruta)));
        org.junit.jupiter.api.Assertions.assertEquals(ruta,context.getEnvironment().getProperty("app.upload.dir"));
        context.register(Config.class);
        // Register already constructed test doubles directly. This avoids autowiring
        // persistence dependencies into Mockito instances during bean initialization.
        context.addBeanFactoryPostProcessor(factory -> {
            factory.registerSingleton("usuariosPrueba", mock(UsuarioSecurityService.class));
            factory.registerSingleton("cuentasPrueba", cuentas);
            factory.registerSingleton("fotosPrueba", fotos);
            factory.registerSingleton("configuracionSistemaPrueba", mock(ConfiguracionSistemaService.class));
        });
        context.refresh();
        mvc=MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
    }
    @AfterEach void close(){if(context!=null)context.close();}
    @Test void csrfRestauracionesFotosYAsistente() throws Exception {
        mvc.perform(post("/api/restauraciones/crear").with(user("u").roles("USER"))).andExpect(status().isForbidden());
        mvc.perform(post("/api/restauraciones/crear").with(user("u").roles("USER")).with(csrf().asHeader())).andExpect(status().isOk());
        mvc.perform(delete("/api/usuario/1/foto").with(user("u").roles("USER"))).andExpect(status().isForbidden());
        mvc.perform(delete("/api/usuario/1/foto").with(user("u").roles("USER")).with(csrf().asHeader())).andExpect(status().isOk());
        mvc.perform(post("/azoe").with(user("u").roles("USER"))).andExpect(status().isForbidden());
        mvc.perform(post("/azoe").with(user("u").roles("USER")).with(csrf())).andExpect(status().isOk());
    }
    @Test void newsOnlyAdminMayChangeGlobalPreference() throws Exception {
        mvc.perform(get("/novedades")).andExpect(status().is3xxRedirection());
        mvc.perform(get("/novedades").with(user("u").roles("USER"))).andExpect(status().isOk());
        mvc.perform(post("/novedades/preferencia").with(user("a").roles("ADMIN"))).andExpect(status().isForbidden());
        mvc.perform(post("/novedades/preferencia").with(user("u").roles("USER")).with(csrf())).andExpect(status().isForbidden());
        mvc.perform(post("/novedades/preferencia").with(user("a").roles("ADMIN")).with(csrf())).andExpect(status().isOk());
    }
    @Test void layoutEndpointsUseActualSecurityChain() throws Exception {
        mvc.perform(get("/api/aurora/layouts")).andExpect(status().is3xxRedirection());
        mvc.perform(get("/api/aurora/layouts").with(user("u").roles("USER"))).andExpect(status().isOk());
        mvc.perform(put("/api/aurora/layouts/home-workspace").with(user("u").roles("USER"))).andExpect(status().isForbidden());
        mvc.perform(put("/api/aurora/layouts/home-workspace").with(user("u").roles("USER")).with(csrf().asHeader())).andExpect(status().isOk());
        mvc.perform(post("/api/aurora/layouts/reset").with(user("u").roles("USER"))).andExpect(status().isForbidden());
        mvc.perform(post("/api/aurora/layouts/reset").with(user("u").roles("USER")).with(csrf().asHeader())).andExpect(status().isOk());
    }
    @Test void rolesYDiagnostico() throws Exception {
        mvc.perform(put("/api/usuarios/1").with(user("u").roles("USER")).with(csrf())).andExpect(status().isForbidden());
        mvc.perform(put("/api/usuarios/1").with(user("a").roles("ADMIN")).with(csrf())).andExpect(status().isOk());
        mvc.perform(post("/debug/generar-alertas").with(user("a").roles("ADMIN"))).andExpect(status().isForbidden());
        mvc.perform(post("/debug/generar-alertas").with(user("u").roles("USER")).with(csrf())).andExpect(status().isForbidden());
        mvc.perform(post("/debug/generar-alertas").with(user("a").roles("ADMIN")).with(csrf())).andExpect(status().isOk());
        mvc.perform(get("/debug/generar-alertas").with(user("a").roles("ADMIN"))).andExpect(status().isMethodNotAllowed());
        mvc.perform(post("/marcaciones/presupuesto").with(user("u").roles("USER")).with(csrf())).andExpect(status().isForbidden());
    }
    @Test void catalogosGlobalesSoloAdminPuedeModificar() throws Exception {
        for(String ruta:java.util.List.of("/api/categorias","/api/tipo_movimientos","/api/estado_pedidos","/api/tipo_correos","/api/tipo_direccions","/api/tipo_telefonos","/api/tipo_proyeccions")){
            mvc.perform(get(ruta).with(user("u").roles("USER"))).andExpect(status().isOk());
            for(var metodo:java.util.List.of(org.springframework.http.HttpMethod.POST,org.springframework.http.HttpMethod.PUT,org.springframework.http.HttpMethod.PATCH,org.springframework.http.HttpMethod.DELETE)){
                String objetivo=metodo.equals(org.springframework.http.HttpMethod.POST)?ruta:ruta+"/1";
                mvc.perform(request(metodo,objetivo).with(user("u").roles("USER")).with(csrf())).andExpect(status().isForbidden());
                mvc.perform(request(metodo,objetivo).with(user("a").roles("ADMIN")).with(csrf())).andExpect(status().isOk());
            }
        }
    }
    @Test void privacidadPublicaYContactoSuspendido() throws Exception {
        for(String ruta:java.util.List.of("/privacidad","/terminos","/cookies","/reembolsos")){
            mvc.perform(get(ruta)).andExpect(status().isOk()).andExpect(header().string("Referrer-Policy","no-referrer"));
        }
        mvc.perform(post("/contacto").with(user("u").roles("USER")).with(csrf())).andExpect(status().isForbidden());
        mvc.perform(post("/contacto").with(user("a").roles("ADMIN")).with(csrf())).andExpect(status().isForbidden());
        mvc.perform(post("/azoe").with(user("u").roles("USER")).with(csrf())).andExpect(status().isOk()).andExpect(header().string("Referrer-Policy","no-referrer"));
    }
    @Test void loginLogoutYCsrfGlobal() throws Exception {
        mvc.perform(post("/login").param("correo","u").param("contrasena","x")).andExpect(status().isForbidden());
        mvc.perform(post("/logout").with(user("u").roles("USER"))).andExpect(status().isForbidden());
        mvc.perform(post("/logout").with(user("u").roles("USER")).with(csrf())).andExpect(redirectedUrl("/auth/login?logout"));
        mvc.perform(post("/legacy-probe").with(user("u").roles("USER"))).andExpect(status().isForbidden());
        mvc.perform(post("/legacy-probe").with(user("u").roles("USER")).with(csrf())).andExpect(status().isOk());
    }
    @Test void migracionLegacyYRecuperacionAdministrativa() throws Exception {
        mvc.perform(post("/api/ventas").with(user("u").roles("USER"))).andExpect(status().isForbidden());
        mvc.perform(post("/api/ventas").with(user("u").roles("USER")).with(csrf())).andExpect(status().isOk());
        mvc.perform(post("/clientes/1/eliminar").with(user("u").roles("USER")).with(csrf())).andExpect(status().isForbidden());
        mvc.perform(post("/clientes/1/eliminar").with(user("a").roles("ADMIN")).with(csrf())).andExpect(status().isOk());
        mvc.perform(post("/usuarios/2/restablecer-contrasena").with(user("u").roles("USER")).with(csrf())).andExpect(status().isForbidden());
        mvc.perform(post("/usuarios/2/restablecer-contrasena").with(user("a").roles("ADMIN")).with(csrf())).andExpect(status().isOk());
        mvc.perform(get("/api/alertas/generar-alerta").with(user("a").roles("ADMIN"))).andExpect(status().isMethodNotAllowed());
        mvc.perform(post("/api/alertas/generar-alerta").with(user("u").roles("USER")).with(csrf())).andExpect(status().isForbidden());
    }
    @Test void archivoPrivadoNoSeCacheaNiSeSirveSinSesion() throws Exception {
        mvc.perform(get(FOTO)).andExpect(status().is3xxRedirection());
        mvc.perform(get(FOTO).with(user("u").roles("USER")))
            .andExpect(status().isOk())
            .andExpect(content().bytes(PNG))
            .andExpect(header().string("Cache-Control",org.hamcrest.Matchers.containsString("no-store")));
        mvc.perform(get("/uploads/restauracion/fixture.png").with(user("u").roles("USER"))).andExpect(status().isOk());
        mvc.perform(get("/uploads/fixture.txt").with(user("u").roles("USER"))).andExpect(status().isNotFound());
        mvc.perform(get("/uploads/perfil/huerfana.png").with(user("u").roles("USER"))).andExpect(status().isNotFound());
        mvc.perform(get("/uploads/perfil/no-existe.png").with(user("u").roles("USER"))).andExpect(status().isNotFound());
        org.mockito.Mockito.when(cuentas.existsByFotoPerfil(FOTO)).thenReturn(false);
        mvc.perform(get(FOTO).with(user("u").roles("USER"))).andExpect(status().isNotFound());
    }

    @Test void transicionSoloTrasAutenticacionReal() throws Exception {
        String correo="prueba@example.invalid", clave="Frase de prueba local";
        var encoder=context.getBean(org.springframework.security.crypto.password.PasswordEncoder.class);
        var cuenta=com.sena.meciccolombia.mediccolombia.domain.Usuario.builder()
                .id(1L).correo(correo).nombre("Prueba").rol("EMPLEADO").activo(true)
                .contrasena(encoder.encode(clave)).build();
        var principal=new MyUserDetails(cuenta,java.util.List.of(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_EMPLEADO")));
        org.mockito.Mockito.when(context.getBean(UsuarioSecurityService.class).loadUserByUsername(correo)).thenReturn(principal);
        mvc.perform(post("/login").header("X-Asuras-Login","transition-v1").param("correo",correo).param("contrasena",clave))
            .andExpect(status().isForbidden()).andExpect(header().doesNotExist("X-Asuras-Login"));
        mvc.perform(post("/login").with(csrf()).header("X-Asuras-Login","transition-v1").param("correo",correo).param("contrasena","incorrecta"))
            .andExpect(status().isUnauthorized()).andExpect(header().doesNotExist("X-Asuras-Login"))
            .andExpect(request().sessionAttributeDoesNotExist(NovedadesAuthenticationSuccessHandler.TRANSITION_SESSION));
        var resultado=mvc.perform(post("/login").with(csrf()).header("X-Asuras-Login","transition-v1").param("correo",correo).param("contrasena",clave))
            .andExpect(status().isNoContent()).andExpect(header().string("X-Asuras-Login","accepted"))
            .andExpect(header().string("Cache-Control",org.hamcrest.Matchers.containsString("no-store")))
            .andExpect(request().sessionAttribute(NovedadesAuthenticationSuccessHandler.TRANSITION_SESSION,true)).andReturn();
        mvc.perform(get(FOTO).session((org.springframework.mock.web.MockHttpSession)resultado.getRequest().getSession(false)))
            .andExpect(status().isOk());
        mvc.perform(post("/login").with(csrf()).param("correo",correo).param("contrasena",clave))
            .andExpect(redirectedUrl("/principal")).andExpect(header().doesNotExist("X-Asuras-Login"));
        mvc.perform(post("/login").with(csrf()).param("correo",correo).param("contrasena","incorrecta"))
            .andExpect(redirectedUrl("/auth/login?error"));
    }
}

