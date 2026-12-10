package com.sena.meciccolombia.mediccolombia.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.Objects;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.web.authentication.LoginUrlAuthenticationEntryPoint;
import org.springframework.security.authentication.InsufficientAuthenticationException;
import org.springframework.web.filter.OncePerRequestFilter;

/** Revalidate app-owned principals; an old session cannot retain a revoked role or password. */
public final class SesionVigenteFilter extends OncePerRequestFilter {
    private final UsuarioSecurityService usuarios;
    public SesionVigenteFilter(UsuarioSecurityService usuarios){this.usuarios=usuarios;}
    @Override protected boolean shouldNotFilter(HttpServletRequest request){
        String path=request.getRequestURI().substring(request.getContextPath().length());
        return path.startsWith("/css/")||path.startsWith("/js/")||path.startsWith("/img/")||path.startsWith("/fonts/");
    }
    static boolean coincide(MyUserDetails anterior, MyUserDetails actual){
        return actual!=null&&actual.isEnabled()&&Objects.equals(anterior.getId(),actual.getId())
                &&Objects.equals(anterior.getUsername(),actual.getUsername())
                &&Objects.equals(anterior.getRol(),actual.getRol())
                &&Objects.equals(anterior.getPassword(),actual.getPassword());
    }
    @Override protected void doFilterInternal(HttpServletRequest request,HttpServletResponse response,FilterChain chain)throws ServletException,IOException{
        var auth=SecurityContextHolder.getContext().getAuthentication();
        if(auth!=null&&auth.isAuthenticated()&&auth.getPrincipal() instanceof MyUserDetails principal){
            boolean vigente;
            try{
                var nuevo=usuarios.loadUserByUsername(principal.getUsername());
                vigente=nuevo instanceof MyUserDetails actual&&coincide(principal,actual);
            }catch(UsernameNotFoundException ex){vigente=false;}
            catch(RuntimeException ex){response.sendError(503,"No se pudo comprobar la sesión.");return;}
            if(!vigente){
                SecurityContextHolder.clearContext();
                var session=request.getSession(false);if(session!=null)session.invalidate();
                new LoginUrlAuthenticationEntryPoint("/auth/login?reauth").commence(request,response,new InsufficientAuthenticationException("La sesión cambió"));
                return;
            }
        }
        chain.doFilter(request,response);
    }
}
