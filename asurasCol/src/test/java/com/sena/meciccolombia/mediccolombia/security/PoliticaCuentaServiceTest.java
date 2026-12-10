package com.sena.meciccolombia.mediccolombia.security;

import com.sena.meciccolombia.mediccolombia.component.EstadoUsuarioMapper;
import com.sena.meciccolombia.mediccolombia.component.MovimientoProdMapper;
import com.sena.meciccolombia.mediccolombia.component.UsuarioMapper;
import com.sena.meciccolombia.mediccolombia.dao.EstadoUsuarioDAO;
import com.sena.meciccolombia.mediccolombia.dao.MovimientoProdDAO;
import com.sena.meciccolombia.mediccolombia.dao.UsuarioDAO;
import com.sena.meciccolombia.mediccolombia.domain.Usuario;
import com.sena.meciccolombia.mediccolombia.service.impl.UsuarioServiceImpl;
import com.sena.meciccolombia.mediccolombia.web.dto.request.UsuarioCreateRequestDTO;
import com.sena.meciccolombia.mediccolombia.web.dto.request.UsuarioCambiarContrasenaDTO;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.password.PasswordEncoder;
import java.util.Optional;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class PoliticaCuentaServiceTest {
    private final UsuarioDAO dao=mock(UsuarioDAO.class);
    private final PasswordEncoder encoder=mock(PasswordEncoder.class);
    private final UsuarioServiceImpl service=new UsuarioServiceImpl(dao,mock(EstadoUsuarioDAO.class),
        mock(MovimientoProdDAO.class),new UsuarioMapper(),mock(EstadoUsuarioMapper.class),
        mock(MovimientoProdMapper.class),encoder);

    @Test void altaSinClaveOClaveCortaNoConsultaNiGuarda(){
        for(String clave:new String[]{null,"","12345678","é".repeat(37)}){
            var dto=UsuarioCreateRequestDTO.builder().contrasena(clave).build();
            assertThrows(IllegalArgumentException.class,()->service.crear(dto));
        }
        verifyNoInteractions(dao,encoder);
    }
    @Test void altaValidaCodificaYNoGuardaTextoPlano(){
        String clave="Frase de prueba local";
        var dto=UsuarioCreateRequestDTO.builder().nombre("Usuario ficticio")
            .correo("prueba@example.invalid").identificacion("FICTICIO").rol("EMPLEADO").contrasena(clave).build();
        when(encoder.encode(clave)).thenReturn("hash-de-prueba");
        when(dao.save(any(Usuario.class))).thenAnswer(i->i.getArgument(0));
        service.crear(dto);
        var captor=org.mockito.ArgumentCaptor.forClass(Usuario.class);
        verify(dao).save(captor.capture());
        assertEquals("hash-de-prueba",captor.getValue().getContrasena());
        assertTrue(captor.getValue().getActivo());
    }
    @Test void cambioDebilNoModificaCuentaYElValidoExigeClaveActual(){
        var u=Usuario.builder().id(1L).contrasena("hash-previo").build();
        when(dao.findById(1L)).thenReturn(Optional.of(u));
        var dto=UsuarioCambiarContrasenaDTO.builder().contrasenaActual("actual")
            .nuevaContrasena("corta").build();
        assertThrows(IllegalArgumentException.class,()->service.cambiarContrasena(1L,dto));
        verifyNoInteractions(encoder);
        verify(dao,never()).save(any(Usuario.class));
        dto.setNuevaContrasena("Frase de prueba local");
        assertThrows(IllegalArgumentException.class,()->service.cambiarContrasena(1L,dto));
        assertEquals("hash-previo",u.getContrasena());
        verify(dao,never()).save(any(Usuario.class));
        when(encoder.matches("actual","hash-previo")).thenReturn(true);
        when(encoder.encode("Frase de prueba local")).thenReturn("hash-nuevo");
        service.cambiarContrasena(1L,dto);
        assertEquals("hash-nuevo",u.getContrasena());
        verify(dao).save(u);
    }
}
