package com.sena.meciccolombia.mediccolombia.security;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.authentication.AuthenticationProvider;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;

import lombok.RequiredArgsConstructor;

@Configuration
@EnableWebSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    // Global catalogs define shared business rules. Reading remains available to staff.
    private static final String[] CATALOGOS_ADMIN = {
        "/api/categorias", "/api/categorias/**",
        "/api/tipo_movimientos", "/api/tipo_movimientos/**",
        "/api/estado_pedidos", "/api/estado_pedidos/**",
        "/api/tipo_correos", "/api/tipo_correos/**",
        "/api/tipo_direccions", "/api/tipo_direccions/**",
        "/api/tipo_telefonos", "/api/tipo_telefonos/**",
        "/api/tipo_proyeccions", "/api/tipo_proyeccions/**"
    };

    private final UsuarioSecurityService usuarioSecurityService;
    private final NovedadesAuthenticationSuccessHandler novedadesSuccessHandler;

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public AuthenticationProvider authenticationProvider() {
        DaoAuthenticationProvider provider = new DaoAuthenticationProvider(usuarioSecurityService);
        provider.setPasswordEncoder(passwordEncoder());
        return provider;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                .addFilterBefore(new SesionVigenteFilter(usuarioSecurityService), org.springframework.security.web.access.intercept.AuthorizationFilter.class)
                .headers(h -> h.addHeaderWriter(new org.springframework.security.web.header.writers.StaticHeadersWriter("Referrer-Policy", "no-referrer")))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers("/contacto").denyAll()
                        .requestMatchers(org.springframework.http.HttpMethod.GET, "/privacidad", "/terminos", "/cookies", "/reembolsos").permitAll()
                        .requestMatchers(org.springframework.http.HttpMethod.HEAD, "/privacidad", "/terminos", "/cookies", "/reembolsos").permitAll()
                        .requestMatchers(
                                "/",
                                "/auth/login",
                                "/auth/recuperar",
                                "/css/**",
                                "/js/**",
                                "/img/**",
                                "/fonts/**")
                        .permitAll()
                        .requestMatchers("/novedades/preferencia").hasRole("ADMIN")
                        .requestMatchers("/auth/register","/debug/**","/api/alertas/generar-alerta").hasRole("ADMIN")
                        .requestMatchers(org.springframework.http.HttpMethod.POST,"/usuarios","/usuarios/*/actualizar","/usuarios/*/eliminar","/usuarios/*/estado","/usuarios/*/restablecer-contrasena","/perfil/usuarios/*/estado","/configuracion/sistema","/productos/nuevo","/productos/editar/*","/productos/eliminar/*","/productos/alertas/*/resolver","/clientes/*/eliminar","/proveedores/*/eliminar").hasRole("ADMIN")
                        .requestMatchers(org.springframework.http.HttpMethod.POST,"/api/productos","/api/productos/**","/api/estado_usuarios","/api/estado_usuarios/**","/api/tipo_estados","/api/tipo_estados/**").hasRole("ADMIN")
                        .requestMatchers(org.springframework.http.HttpMethod.PUT,"/api/productos","/api/productos/**","/api/estado_usuarios","/api/estado_usuarios/**","/api/tipo_estados","/api/tipo_estados/**").hasRole("ADMIN")
                        .requestMatchers(org.springframework.http.HttpMethod.PATCH,"/api/productos","/api/productos/**","/api/estado_usuarios","/api/estado_usuarios/**","/api/tipo_estados","/api/tipo_estados/**").hasRole("ADMIN")
                        .requestMatchers(org.springframework.http.HttpMethod.DELETE,"/api/productos","/api/productos/**","/api/clientes","/api/clientes/**","/api/proveedores","/api/proveedores/**","/api/estado_usuarios","/api/estado_usuarios/**","/api/tipo_estados","/api/tipo_estados/**").hasRole("ADMIN")
                        .requestMatchers(org.springframework.http.HttpMethod.POST, CATALOGOS_ADMIN).hasRole("ADMIN")
                        .requestMatchers(org.springframework.http.HttpMethod.PUT, CATALOGOS_ADMIN).hasRole("ADMIN")
                        .requestMatchers(org.springframework.http.HttpMethod.PATCH, CATALOGOS_ADMIN).hasRole("ADMIN")
                        .requestMatchers(org.springframework.http.HttpMethod.DELETE, CATALOGOS_ADMIN).hasRole("ADMIN")
                        .anyRequest().authenticated())

                .exceptionHandling(ex -> ex.authenticationEntryPoint(new org.springframework.security.web.authentication.LoginUrlAuthenticationEntryPoint("/auth/login?reauth"))
                        .accessDeniedHandler((request,response,error)->{
                            var auth=org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication();
                            String path=request.getRequestURI().substring(request.getContextPath().length());
                            if(!"/login".equals(path)&& (auth==null||auth instanceof org.springframework.security.authentication.AnonymousAuthenticationToken))
                                new org.springframework.security.web.authentication.LoginUrlAuthenticationEntryPoint("/auth/login?reauth").commence(request,response,new org.springframework.security.authentication.InsufficientAuthenticationException("Vuelve a iniciar sesión",error));
                            else new org.springframework.security.web.access.AccessDeniedHandlerImpl().handle(request,response,error);
                        }))
                .formLogin(form -> form
                        .loginPage("/auth/login")
                        .loginProcessingUrl("/login")
                        .usernameParameter("correo")
                        .passwordParameter("contrasena")
                        .successHandler(novedadesSuccessHandler)
                        .failureHandler((request,response,error)->{
                            if(NovedadesAuthenticationSuccessHandler.transitionRequested(request)){
                                response.setHeader("Cache-Control","no-store");
                                response.setStatus(jakarta.servlet.http.HttpServletResponse.SC_UNAUTHORIZED);
                            }else{
                                new org.springframework.security.web.authentication.SimpleUrlAuthenticationFailureHandler("/auth/login?error")
                                        .onAuthenticationFailure(request,response,error);
                            }
                        })
                        .permitAll())
                .logout(logout -> logout
                        .logoutUrl("/logout")
                        .logoutSuccessUrl("/auth/login?logout")
                        .invalidateHttpSession(true)
                        .deleteCookies("JSESSIONID"));

        return http.build();
    }
}
