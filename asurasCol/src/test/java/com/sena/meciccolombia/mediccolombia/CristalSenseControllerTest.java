package com.sena.meciccolombia.mediccolombia;

import com.sena.meciccolombia.mediccolombia.security.MyUserDetails;
import com.sena.meciccolombia.mediccolombia.service.ConfiguracionUsuarioService;
import com.sena.meciccolombia.mediccolombia.web.controller.view.CristalSenseController;
import org.junit.jupiter.api.Test;
import org.springframework.security.core.Authentication;
import org.springframework.ui.ExtendedModelMap;
import org.springframework.web.servlet.mvc.support.RedirectAttributesModelMap;
import static org.mockito.Mockito.*;
import static org.junit.jupiter.api.Assertions.*;

class CristalSenseControllerTest {
    @Test void normalizaPreferencia(){
        assertEquals(50,CristalSenseController.normalizar(null));
        assertEquals(50,CristalSenseController.normalizar("abc"));
        assertEquals(50,CristalSenseController.normalizar("101"));
        assertEquals(0,CristalSenseController.normalizar("0"));
        assertEquals(100,CristalSenseController.normalizar("100"));
    }
    @Test void guardaSoloUsuarioAutenticadoYValidaLimites(){
        var service=mock(ConfiguracionUsuarioService.class);
        var auth=mock(Authentication.class);
        var principal=mock(MyUserDetails.class);
        when(auth.getPrincipal()).thenReturn(principal);
        when(principal.getId()).thenReturn(17L);
        var controller=new CristalSenseController(service);
        var flash=new RedirectAttributesModelMap();
        controller.guardar(-1,auth,flash);
        controller.guardar(101,auth,flash);
        verifyNoInteractions(service);
        assertEquals("redirect:/configuracion/cristal-sense",controller.guardar(83,auth,new RedirectAttributesModelMap()));
        verify(service).guardarPreferenciaUsuario(17L,CristalSenseController.CLAVE,"83");
        when(service.obtenerPreferenciaUsuario(17L,CristalSenseController.CLAVE,"50")).thenReturn("83");
        var model=new ExtendedModelMap();
        assertEquals("configuracion/cristal-sense",controller.interfaz(model,auth));
        assertEquals(83,model.getAttribute("cristalSense"));
    }
}
