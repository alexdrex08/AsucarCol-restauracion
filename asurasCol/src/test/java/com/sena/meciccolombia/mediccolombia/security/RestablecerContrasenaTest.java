package com.sena.meciccolombia.mediccolombia.security;
import org.junit.jupiter.api.Test;
import com.sena.meciccolombia.mediccolombia.dao.UsuarioDAO;
import com.sena.meciccolombia.mediccolombia.domain.Usuario;
import com.sena.meciccolombia.mediccolombia.web.controller.view.RestablecerContrasenaController;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.servlet.mvc.support.RedirectAttributesModelMap;
import java.util.List;
import java.util.Optional;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class RestablecerContrasenaTest {
    @Test void exigeAdministradorVigenteIdentidadYClave(){
        var dao=mock(UsuarioDAO.class);var encoder=mock(PasswordEncoder.class);
        var c=new RestablecerContrasenaController(dao,encoder);
        var principal=mock(MyUserDetails.class);when(principal.getId()).thenReturn(1L);when(principal.getRol()).thenReturn("EMPLEADO");
        var auth=new UsernamePasswordAuthenticationToken(principal,"",List.of());
        var flash=new RedirectAttributesModelMap();
        String clave="NuevaClave123!";
        assertThrows(AccessDeniedException.class,()->c.reset(2L,"actual",clave,clave,true,auth,flash));
        verifyNoInteractions(dao,encoder);
        when(principal.getRol()).thenReturn("ADMIN");
        var admin=mock(Usuario.class);when(admin.getRol()).thenReturn("ADMIN");when(admin.getContrasena()).thenReturn("hash");
        when(admin.getActivo()).thenReturn(Boolean.TRUE);
        when(dao.findById(1L)).thenReturn(Optional.of(admin));
        var claveIncorrecta=new RedirectAttributesModelMap();
        assertEquals("redirect:/usuarios/2",c.reset(2L,"actual",clave,clave,true,auth,claveIncorrecta));
        assertEquals("La contraseña de administrador es incorrecta. No se ha modificado la contraseña del usuario.",claveIncorrecta.getFlashAttributes().get("error"));
        assertFalse(claveIncorrecta.getFlashAttributes().containsKey("mensaje"));
        verify(dao,never()).findById(2L);
        verify(dao,never()).save(any(Usuario.class));
        verify(encoder,never()).encode(anyString());
        when(encoder.matches("actual","hash")).thenReturn(true);
        when(admin.getActivo()).thenReturn(Boolean.FALSE);
        assertThrows(AccessDeniedException.class,()->c.reset(2L,"actual",clave,clave,true,auth,flash));
        when(admin.getActivo()).thenReturn(Boolean.TRUE);
        c.reset(2L,"actual",clave,clave,false,auth,flash);
        verify(dao,never()).findById(2L);
        var target=mock(Usuario.class);when(dao.findById(2L)).thenReturn(Optional.of(target));when(encoder.encode(clave)).thenReturn("nuevo-hash");
        assertEquals("redirect:/usuarios/2",c.reset(2L,"actual",clave,clave,true,auth,flash));
        verify(target).setContrasena("nuevo-hash");verify(dao).save(target);
    }
}
