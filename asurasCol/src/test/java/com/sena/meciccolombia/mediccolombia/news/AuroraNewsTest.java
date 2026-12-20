package com.sena.meciccolombia.mediccolombia.news;

import com.sena.meciccolombia.mediccolombia.dao.ConfiguracionSistemaDAO;
import com.sena.meciccolombia.mediccolombia.domain.ConfiguracionSistema;
import com.sena.meciccolombia.mediccolombia.security.MyUserDetails;
import com.sena.meciccolombia.mediccolombia.security.NovedadesAuthenticationSuccessHandler;
import com.sena.meciccolombia.mediccolombia.service.ConfiguracionSistemaService;
import com.sena.meciccolombia.mediccolombia.service.impl.ConfiguracionSistemaServiceImpl;
import com.sena.meciccolombia.mediccolombia.web.controller.advice.GlobalModelAttributes;
import com.sena.meciccolombia.mediccolombia.web.controller.view.AuroraNewsController;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.mock.web.*;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.ui.ExtendedModelMap;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.mvc.support.RedirectAttributesModelMap;
import java.util.Optional;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class AuroraNewsTest {
    private final ConfiguracionSistemaService config = mock(ConfiguracionSistemaService.class);
    private Authentication auth(String role) {
        var u=mock(MyUserDetails.class);
        when(u.getRol()).thenReturn(role);
        var a=mock(Authentication.class);
        when(a.isAuthenticated()).thenReturn(true);
        when(a.getPrincipal()).thenReturn(u);
        return a;
    }
    @AfterEach void clear(){SecurityContextHolder.clearContext();}

    @Test void manualViewIndependentOfAutomaticSetting() {
        when(config.obtenerValor("NOVEDADES_AL_INICIAR")).thenReturn("false");
        var c=new AuroraNewsController(config,true);
        var admin=new ExtendedModelMap();
        assertEquals("novedades/index",c.ver(admin,auth("ADMIN")));
        assertEquals(false,admin.get("newsAutomatic"));
        assertEquals(true,admin.get("newsPreferenceAvailable"));
        var employee=new ExtendedModelMap();
        assertEquals("novedades/index",c.ver(employee,auth("EMPLEADO")));
        assertEquals(false,employee.get("newsAdmin"));
        assertFalse(employee.containsAttribute("newsAutomatic"));
        verify(config,times(1)).obtenerValor("NOVEDADES_AL_INICIAR");
    }

    @Test void administrativeWritesAreStrictAndBetaGated() {
        var c=new AuroraNewsController(config,true);
        var flash=new RedirectAttributesModelMap();
        assertEquals(403,assertThrows(ResponseStatusException.class,()->c.guardar("true",auth("EMPLEADO"),flash)).getStatusCode().value());
        assertEquals(400,assertThrows(ResponseStatusException.class,()->c.guardar("yes",auth("ADMIN"),flash)).getStatusCode().value());
        assertEquals(404,assertThrows(ResponseStatusException.class,()->new AuroraNewsController(config,false).ver(new ExtendedModelMap(),auth("ADMIN"))).getStatusCode().value());
        assertEquals(403,assertThrows(ResponseStatusException.class,()->c.ver(new ExtendedModelMap(),null)).getStatusCode().value());
        verifyNoInteractions(config);
        assertEquals("redirect:/novedades",c.guardar("false",auth("ADMIN"),flash));
        verify(config).guardarNovedades(false);
        assertTrue(flash.getFlashAttributes().containsKey("mensaje"));
    }

    @Test void configFailureIsVisibleWithoutBlockingNews() {
        when(config.obtenerValor("NOVEDADES_AL_INICIAR")).thenThrow(new IllegalStateException());
        doThrow(new IllegalStateException()).when(config).guardarNovedades(true);
        var model=new ExtendedModelMap();
        var c=new AuroraNewsController(config,true);
        assertEquals("novedades/index",c.ver(model,auth("ADMIN")));
        assertEquals(false,model.get("newsPreferenceAvailable"));
        var flash=new RedirectAttributesModelMap();
        assertEquals("redirect:/novedades",c.guardar("true",auth("ADMIN"),flash));
        assertTrue(flash.getFlashAttributes().containsKey("error"));
        assertFalse(flash.getFlashAttributes().containsKey("mensaje"));
    }

    @Test void existingParameterOrMissingRowUsesSameKey() {
        var dao=mock(ConfiguracionSistemaDAO.class);
        var service=new ConfiguracionSistemaServiceImpl(dao);
        when(dao.findByClave("NOVEDADES_AL_INICIAR")).thenReturn(Optional.empty());
        service.guardarNovedades(false);
        var capture=ArgumentCaptor.forClass(ConfiguracionSistema.class);
        verify(dao).saveAndFlush(capture.capture());
        var row=capture.getValue();
        assertEquals("NOVEDADES_AL_INICIAR",row.getClave());
        assertEquals("false",row.getValor());
        row.setId(12L);row.setDescripcion("Existente");
        when(dao.findByClave("NOVEDADES_AL_INICIAR")).thenReturn(Optional.of(row));
        service.guardarNovedades(true);
        assertEquals(12L,row.getId());
        assertEquals("true",row.getValor());
        assertEquals("Existente",row.getDescripcion());
        verify(dao,times(2)).saveAndFlush(row);
    }

    @Test void onlyLandingDocumentConsumesAndOnlyOnce() {
        var model=new GlobalModelAttributes();
        ReflectionTestUtils.setField(model,"auroraGlassBetaEnabled",true);
        SecurityContextHolder.getContext().setAuthentication(auth("EMPLEADO"));
        var session=new MockHttpSession();
        session.setAttribute("novedadesMostrar",true);
        var request=new MockHttpServletRequest("GET","/asuras/api/anything");
        request.setContextPath("/asuras");
        assertFalse(model.mostrarNovedadesAhora(session,request));
        request.setRequestURI("/asuras/principal");request.addHeader("Sec-Fetch-Dest","empty");
        assertFalse(model.mostrarNovedadesAhora(session,request));
        request.removeHeader("Sec-Fetch-Dest");request.addHeader("Sec-Fetch-Dest","document");
        request.addHeader("Purpose","prefetch");
        assertFalse(model.mostrarNovedadesAhora(session,request));
        request.removeHeader("Purpose");
        assertTrue(model.mostrarNovedadesAhora(session,request));
        assertFalse(model.mostrarNovedadesAhora(session,request));
    }

    @Test void loginClearsStaleFlagAndNeverDependsOnNewsRead() throws Exception {
        var handler=new NovedadesAuthenticationSuccessHandler();
        ReflectionTestUtils.setField(handler,"configuracionService",config);
        var request=new MockHttpServletRequest();
        var session=request.getSession();
        session.setAttribute("novedadesMostrar",true);
        when(config.obtenerValor("NOVEDADES_AL_INICIAR")).thenReturn("false");
        var response=new MockHttpServletResponse();
        handler.onAuthenticationSuccess(request,response,auth("EMPLEADO"));
        assertNull(session.getAttribute("novedadesMostrar"));
        assertEquals("/principal",response.getRedirectedUrl());
        when(config.obtenerValor("NOVEDADES_AL_INICIAR")).thenReturn("true");
        request.addHeader("X-Asuras-Login","transition-v1");
        response=new MockHttpServletResponse();handler.onAuthenticationSuccess(request,response,auth("EMPLEADO"));
        assertEquals(true,session.getAttribute("novedadesMostrar"));
        assertEquals(204,response.getStatus());
        when(config.obtenerValor("NOVEDADES_AL_INICIAR")).thenThrow(new IllegalStateException());
        response=new MockHttpServletResponse();handler.onAuthenticationSuccess(request,response,auth("EMPLEADO"));
        assertNull(session.getAttribute("novedadesMostrar"));
        assertEquals(204,response.getStatus());
    }
}
