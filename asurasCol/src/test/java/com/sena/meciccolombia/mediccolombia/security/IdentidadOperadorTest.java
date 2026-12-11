package com.sena.meciccolombia.mediccolombia.security;

import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import com.sena.meciccolombia.mediccolombia.domain.Usuario;
import com.sena.meciccolombia.mediccolombia.service.IVentaRegistroService;
import com.sena.meciccolombia.mediccolombia.service.MovimientoProdService;
import com.sena.meciccolombia.mediccolombia.web.controller.VentaRegistroController;
import com.sena.meciccolombia.mediccolombia.web.controller.MovimientoProdController;
import com.sena.meciccolombia.mediccolombia.web.dto.request.VentaRegistroRequestDTO;
import com.sena.meciccolombia.mediccolombia.web.dto.request.MovimientoProdRequestDTO;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class IdentidadOperadorTest {
    private UsernamePasswordAuthenticationToken auth(String rol, boolean activo) {
        var roles = List.<GrantedAuthority>of(new SimpleGrantedAuthority("ROLE_" + rol));
        var u = Usuario.builder().id(7L).rol(rol).activo(activo).build();
        return new UsernamePasswordAuthenticationToken(new MyUserDetails(u, roles), "", roles);
    }
    @Test void ventaNoPermiteAtribuirResponsabilidadAjena() {
        var servicio = mock(IVentaRegistroService.class);
        var api = new VentaRegistroController(servicio);
        var dto = new VentaRegistroRequestDTO();
        dto.setIdUsuario(8L);
        assertThrows(AccessDeniedException.class, () -> api.registrarVenta(dto, auth("EMPLEADO", true)));
        assertThrows(AccessDeniedException.class, () -> api.registrarVenta(dto, auth("ADMIN", true)));
        assertThrows(AccessDeniedException.class, () -> api.registrarVenta(dto, null));
        assertThrows(AccessDeniedException.class, () -> api.registrarVenta(dto, auth("EMPLEADO", false)));
        verifyNoInteractions(servicio);
        dto.setIdUsuario(null);
        api.registrarVenta(dto, auth("EMPLEADO", true));
        assertEquals(7L, dto.getIdUsuario());
        verify(servicio).registrarVenta(dto);
    }
    @Test void movimientoNoPermiteAtribuirResponsabilidadAjena() {
        var servicio = mock(MovimientoProdService.class);
        var api = new MovimientoProdController(servicio);
        var dto = new MovimientoProdRequestDTO();
        dto.setIdUsuario(8L);
        assertThrows(AccessDeniedException.class, () -> api.crear(dto, auth("EMPLEADO", true)));
        assertThrows(AccessDeniedException.class, () -> api.crear(dto, auth("ADMIN", true)));
        assertThrows(AccessDeniedException.class, () -> api.crear(dto, null));
        verifyNoInteractions(servicio);
        dto.setIdUsuario(7L);
        api.crear(dto, auth("EMPLEADO", true));
        verify(servicio).registrarMovimiento(dto);
        var sinId = new MovimientoProdRequestDTO();
        api.crear(sinId, auth("ADMIN", true));
        assertEquals(7L, sinId.getIdUsuario());
        verify(servicio).registrarMovimiento(sinId);
    }
}
