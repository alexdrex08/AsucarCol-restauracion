package com.sena.meciccolombia.mediccolombia.security;

import com.sena.meciccolombia.mediccolombia.dao.UsuarioDAO;
import com.sena.meciccolombia.mediccolombia.domain.Usuario;
import com.sena.meciccolombia.mediccolombia.service.UsuarioService;
import com.sena.meciccolombia.mediccolombia.web.controller.view.UsuarioFotoController;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import java.util.List;
import java.util.Optional;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class UsuarioFotoPermisosTest {
    @Test void eliminarExigeTitularOAdministrador(){
        var dao=mock(UsuarioDAO.class);
        var controller=new UsuarioFotoController(mock(UsuarioService.class),dao);
        var principal=mock(MyUserDetails.class);
        when(principal.getId()).thenReturn(1L);
        when(principal.getRol()).thenReturn("USER");
        var auth=new UsernamePasswordAuthenticationToken(principal,"",List.of());
        assertEquals(401,controller.eliminarFoto(2L,null).getStatusCode().value());
        assertEquals(403,controller.eliminarFoto(2L,auth).getStatusCode().value());
        verifyNoInteractions(dao);
        var own=mock(Usuario.class);
        when(dao.findById(1L)).thenReturn(Optional.of(own));
        assertEquals(200,controller.eliminarFoto(1L,auth).getStatusCode().value());
        verify(own).setFotoPerfil(null);verify(dao).save(own);
        when(principal.getRol()).thenReturn("ADMIN");
        var other=mock(Usuario.class);
        when(dao.findById(2L)).thenReturn(Optional.of(other));
        assertEquals(200,controller.eliminarFoto(2L,auth).getStatusCode().value());
        verify(other).setFotoPerfil(null);verify(dao).save(other);
    }
}
