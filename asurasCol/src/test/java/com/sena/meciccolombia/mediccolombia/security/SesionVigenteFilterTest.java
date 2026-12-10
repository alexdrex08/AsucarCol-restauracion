package com.sena.meciccolombia.mediccolombia.security;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.*;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import java.util.List;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class SesionVigenteFilterTest {
    private MyUserDetails principal(String rol,String hash,boolean activo){
        var u=mock(MyUserDetails.class);
        when(u.getId()).thenReturn(1L);when(u.getUsername()).thenReturn("usuario@local.test");
        when(u.getRol()).thenReturn(rol);when(u.getPassword()).thenReturn(hash);when(u.isEnabled()).thenReturn(activo);
        return u;
    }
    @Test void verificaRolClaveYEstado(){
        var anterior=principal("ADMIN","hash",true);
        assertTrue(SesionVigenteFilter.coincide(anterior,principal("ADMIN","hash",true)));
        assertFalse(SesionVigenteFilter.coincide(anterior,principal("EMPLEADO","hash",true)));
        assertFalse(SesionVigenteFilter.coincide(anterior,principal("ADMIN","otro",true)));
        assertFalse(SesionVigenteFilter.coincide(anterior,principal("ADMIN","hash",false)));
    }
    @Test void invalidaSesionRevocada()throws Exception{
        var servicio=mock(UsuarioSecurityService.class);var anterior=principal("ADMIN","hash",true);
        var actual=principal("EMPLEADO","hash",true);
        String correo=anterior.getUsername();
        when(servicio.loadUserByUsername(correo)).thenReturn(actual);
        var req=new MockHttpServletRequest("GET","/principal");var session=new MockHttpSession();req.setSession(session);
        var res=new MockHttpServletResponse();var chain=new MockFilterChain();
        SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken(anterior,"",List.of()));
        try{
            new SesionVigenteFilter(servicio).doFilter(req,res,chain);
            assertTrue(session.isInvalid());assertNull(SecurityContextHolder.getContext().getAuthentication());
            assertTrue(res.getRedirectedUrl().endsWith("/auth/login?reauth"));assertNull(chain.getRequest());
        }finally{SecurityContextHolder.clearContext();}
    }
}
