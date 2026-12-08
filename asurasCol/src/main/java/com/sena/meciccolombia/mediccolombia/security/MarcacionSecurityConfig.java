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
        http.securityMatcher("/marcaciones","/marcaciones/**","/azoe","/azoe/**","/exportaciones","/exportaciones/**","/configuracion/cristal-sense","/configuracion/cristal-sense/**")
            .authorizeHttpRequests(auth->auth.requestMatchers("/marcaciones/presupuesto").hasRole("ADMIN")
                .anyRequest().authenticated())
            .exceptionHandling(ex->ex.authenticationEntryPoint(new LoginUrlAuthenticationEntryPoint("/auth/login")));
        return http.build();
    }
}
