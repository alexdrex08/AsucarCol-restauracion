package com.sena.meciccolombia.mediccolombia.security;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.annotation.Order;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.LoginUrlAuthenticationEntryPoint;

@Configuration
public class MarcacionSecurityConfig {
    // Cadena específica: CSRF permanece habilitado, igual que en la cadena general.
    @Bean
    @Order(1)
    public SecurityFilterChain marcacionSecurityFilterChain(HttpSecurity http, UsuarioSecurityService usuarios) throws Exception {
        var reauth=new LoginUrlAuthenticationEntryPoint("/auth/login?reauth");
        var denied=new org.springframework.security.web.access.AccessDeniedHandlerImpl();
        http.addFilterBefore(new SesionVigenteFilter(usuarios), org.springframework.security.web.access.intercept.AuthorizationFilter.class);
        http.securityMatcher("/marcaciones","/marcaciones/**","/azoe","/azoe/**","/exportaciones","/exportaciones/**","/configuracion/cristal-sense","/configuracion/cristal-sense/**","/api/restauraciones","/api/restauraciones/**","/api/usuario","/api/usuario/**","/api/usuarios","/api/usuarios/**")
            .headers(h -> h.addHeaderWriter(new org.springframework.security.web.header.writers.StaticHeadersWriter("Referrer-Policy", "no-referrer")))
            .authorizeHttpRequests(auth->auth.requestMatchers("/marcaciones/presupuesto").hasRole("ADMIN")
                .requestMatchers(org.springframework.http.HttpMethod.POST,"/api/usuarios","/api/usuarios/**").hasRole("ADMIN")
                .requestMatchers(org.springframework.http.HttpMethod.PUT,"/api/usuarios","/api/usuarios/**").hasRole("ADMIN")
                .requestMatchers(org.springframework.http.HttpMethod.PATCH,"/api/usuarios","/api/usuarios/**").hasRole("ADMIN")
                .requestMatchers(org.springframework.http.HttpMethod.DELETE,"/api/usuarios","/api/usuarios/**").hasRole("ADMIN")
                .anyRequest().authenticated())
            .exceptionHandling(ex->ex.authenticationEntryPoint(reauth).accessDeniedHandler((request,response,error)->{
                var auth=org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication();
                if(auth==null||auth instanceof org.springframework.security.authentication.AnonymousAuthenticationToken)
                    reauth.commence(request,response,new org.springframework.security.authentication.InsufficientAuthenticationException("Vuelve a iniciar sesión",error));
                else denied.handle(request,response,error);
            }));
        return http.build();
    }
}
