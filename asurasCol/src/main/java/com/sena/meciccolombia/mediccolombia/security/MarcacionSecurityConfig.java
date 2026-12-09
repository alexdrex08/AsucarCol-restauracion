package com.sena.meciccolombia.mediccolombia.security;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.annotation.Order;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.LoginUrlAuthenticationEntryPoint;

@Configuration
public class MarcacionSecurityConfig {
    // Protege los nuevos formularios con CSRF sin cambiar las rutas antiguas.
    @Bean
    @Order(1)
    public SecurityFilterChain marcacionSecurityFilterChain(HttpSecurity http) throws Exception {
        var reauth=new LoginUrlAuthenticationEntryPoint("/auth/login?reauth");
        var denied=new org.springframework.security.web.access.AccessDeniedHandlerImpl();
        http.securityMatcher("/marcaciones","/marcaciones/**","/azoe","/azoe/**","/exportaciones","/exportaciones/**","/configuracion/cristal-sense","/configuracion/cristal-sense/**")
            .authorizeHttpRequests(auth->auth.requestMatchers("/marcaciones/presupuesto").hasRole("ADMIN")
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
