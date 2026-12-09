package com.sena.meciccolombia.mediccolombia.service;

import java.util.HashMap;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.web.csrf.DefaultCsrfToken;
import com.sena.meciccolombia.mediccolombia.security.MyUserDetails;
import com.sena.meciccolombia.mediccolombia.web.controller.view.AzoeController;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.mockito.ArgumentMatchers.*;

class AzoeTratoControllerTest {
 @Test void preferenciaPorCuentaYDiferimientoPorSesion(){
   ConfiguracionUsuarioService prefs=mock(ConfiguracionUsuarioService.class);
   Map<Long,String> data=new HashMap<>();
   when(prefs.obtenerPreferenciaUsuario(anyLong(),eq(AzoeTrato.CLAVE),eq(""))).thenAnswer(i->data.getOrDefault(i.getArgument(0),""));
   doAnswer(i->{data.put(i.getArgument(0),i.getArgument(2));return null;}).when(prefs).guardarPreferenciaUsuario(anyLong(),eq(AzoeTrato.CLAVE),anyString());
   var controller=new AzoeController(mock(AzoeService.class),prefs);
   var csrf=new DefaultCsrfToken("X-CSRF-TOKEN","_csrf","token");
   var auth=auth(1L,"ANA","ana");var session=new MockHttpSession();
   assertFalse(controller.iniciar(session,csrf,auth).getBody().trato().elegido());
   assertTrue(controller.elegirTrato(new AzoeController.ElegirTrato("later",null),session,auth).getBody().diferido());
   assertFalse(controller.iniciar(new MockHttpSession(),csrf,auth).getBody().trato().diferido());
   controller.elegirTrato(new AzoeController.ElegirTrato("alias","Tivo"),session,auth);
   assertEquals("¡Hola, Tivo!",controller.iniciar(new MockHttpSession(),csrf,auth).getBody().conversacion().bienvenida().titulo());
   assertEquals("¡Hola, Tivo!",controller.limpiar(session,auth).getBody().bienvenida().titulo());
   var other=auth(2L,"PEDRO","pedro");
   assertFalse(controller.iniciar(new MockHttpSession(),csrf,other).getBody().trato().elegido());
   controller.elegirTrato(new AzoeController.ElegirTrato("system",null),session,auth);
   assertEquals("Ana",controller.iniciar(new MockHttpSession(),csrf,auth).getBody().trato().nombre());
   assertThrows(org.springframework.web.server.ResponseStatusException.class,()->controller.elegirTrato(new AzoeController.ElegirTrato("alias","<script>"),session,auth));
 }
 private static UsernamePasswordAuthenticationToken auth(long id,String nombre,String correo){
   var user=mock(MyUserDetails.class);
   when(user.getId()).thenReturn(id);when(user.getNombre()).thenReturn(nombre);when(user.getUsername()).thenReturn(correo);
   return new UsernamePasswordAuthenticationToken(user,"",java.util.List.of());
 }
}
