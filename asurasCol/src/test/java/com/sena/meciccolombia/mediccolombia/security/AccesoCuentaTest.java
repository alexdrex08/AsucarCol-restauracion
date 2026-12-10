package com.sena.meciccolombia.mediccolombia.security;
import com.sena.meciccolombia.mediccolombia.domain.Usuario;
import com.sena.meciccolombia.mediccolombia.service.UsuarioService;
import com.sena.meciccolombia.mediccolombia.service.EstadoUsuarioService;
import com.sena.meciccolombia.mediccolombia.web.controller.UsuarioController;
import com.sena.meciccolombia.mediccolombia.web.controller.EstadoUsuarioController;
import com.sena.meciccolombia.mediccolombia.web.dto.request.UsuarioCambiarContrasenaDTO;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.access.AccessDeniedException;
import java.util.List;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
class AccesoCuentaTest {
    private UsernamePasswordAuthenticationToken auth(long id,String rol,boolean activo){
        var grants=List.<org.springframework.security.core.GrantedAuthority>of(new SimpleGrantedAuthority("ROLE_"+rol));
        var u=Usuario.builder().id(id).rol(rol).activo(activo).build();
        return new UsernamePasswordAuthenticationToken(new MyUserDetails(u,grants),"",grants);
    }
    @Test void deniegaAntesDeConsultarDatosAjenos(){
        var service=mock(UsuarioService.class);
        var api=new UsuarioController(service);
        var empleado=auth(1L,"EMPLEADO",true);
        assertThrows(AccessDeniedException.class,()->api.listar(empleado));
        assertThrows(AccessDeniedException.class,()->api.buscarPorCorreo("otro@example.invalid",empleado));
        assertThrows(AccessDeniedException.class,()->api.obtenerPorId(2L,empleado));
        assertThrows(AccessDeniedException.class,()->api.obtenerDetalleEstados(2L,empleado));
        assertThrows(AccessDeniedException.class,()->api.obtenerDetalleMovimiento(2L,empleado));
        assertThrows(AccessDeniedException.class,()->api.obtenerPorId(1L,null));
        assertThrows(AccessDeniedException.class,()->api.obtenerPorId(1L,auth(1L,"ADMIN",false)));
        assertThrows(AccessDeniedException.class,()->api.cambiarContrasena(2L,new UsuarioCambiarContrasenaDTO(),auth(1L,"ADMIN",true)));
        verifyNoInteractions(service);
        api.obtenerPorId(1L,empleado);
        api.obtenerDetalleEstados(1L,empleado);
        api.obtenerDetalleMovimiento(1L,empleado);
        api.obtenerPorId(2L,auth(1L,"ADMIN",true));
        verify(service).obtenerPorId(1L);
        verify(service).obtenerPorId(2L);
        verify(service).obtenerDetalle(1L);
        verify(service).obtenerDetalleMovimiento(1L);
    }
    @Test void protegeHistorialEstado(){
        var service=mock(EstadoUsuarioService.class);
        var api=new EstadoUsuarioController(service);
        var empleado=auth(1L,"EMPLEADO",true);
        assertThrows(AccessDeniedException.class,()->api.listar(empleado));
        assertThrows(AccessDeniedException.class,()->api.obtenerPorId(1L,empleado));
        assertThrows(AccessDeniedException.class,()->api.listarPorUsuario(2L,empleado));
        verifyNoInteractions(service);
        api.listarPorUsuario(1L,empleado);
        verify(service).listarPorUsuario(1L);
    }
    @Test void politicaNuevaClave(){
        assertFalse(PoliticaContrasena.valida(null));
        assertFalse(PoliticaContrasena.valida("            "));
        assertFalse(PoliticaContrasena.valida("12345678"));
        assertFalse(PoliticaContrasena.valida("a".repeat(11)));
        assertTrue(PoliticaContrasena.valida("a".repeat(12)));
        assertTrue(PoliticaContrasena.valida("é".repeat(36)));
        assertFalse(PoliticaContrasena.valida("é".repeat(37)));
        assertFalse(PoliticaContrasena.valida("a".repeat(73)));
        assertFalse(PoliticaContrasena.valida("😀".repeat(11)));
        assertTrue(PoliticaContrasena.valida("😀".repeat(12)));
        assertTrue(PoliticaContrasena.valida("😀".repeat(18)));
        assertFalse(PoliticaContrasena.valida("😀".repeat(19)));
        assertThrows(IllegalArgumentException.class,()->PoliticaContrasena.exigir("corta"));
    }
}
