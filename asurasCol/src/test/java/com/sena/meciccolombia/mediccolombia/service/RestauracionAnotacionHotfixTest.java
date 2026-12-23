package com.sena.meciccolombia.mediccolombia.service;
import java.time.LocalDateTime;
import java.util.*;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.*;
import org.mockito.junit.jupiter.MockitoExtension;
import com.sena.meciccolombia.mediccolombia.dao.*;
import com.sena.meciccolombia.mediccolombia.domain.*;
import com.sena.meciccolombia.mediccolombia.service.impl.RestauracionServiceImpl;
import com.sena.meciccolombia.mediccolombia.web.dto.request.CambiarEstadoRequestDTO;
import com.sena.meciccolombia.mediccolombia.web.dto.response.RestauracionDetalleDTO;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
@ExtendWith(MockitoExtension.class)
class RestauracionAnotacionHotfixTest {
 @Mock RestauracionDAO rest;
 @Mock UsuarioDAO usuarios;
 @Mock HistorialRestauracionDAO historial;
 @Mock EstadoRestauracionDAO estados;
 @Spy @InjectMocks RestauracionServiceImpl svc;
 @Test void dosAnotacionesNoCambianEstadoNiFechas(){
   var actual=mock(EstadoRestauracion.class);var r=mock(Restauracion.class);var u=mock(Usuario.class);
   when(rest.bloquearAzoe(1L)).thenReturn(Optional.of(r));when(r.getEstadoActual()).thenReturn(actual);
   when(usuarios.findById(7L)).thenReturn(Optional.of(u));when(historial.save(any(HistorialRestauracion.class))).thenAnswer(i->i.getArgument(0));
   doReturn(RestauracionDetalleDTO.builder().id(1L).build()).when(svc).obtenerDetalle(1L);
   svc.agregarComentario(1L,"Primera nota",7L,List.of());svc.agregarComentario(1L,"Segunda nota",7L,List.of());
   var cap=ArgumentCaptor.forClass(HistorialRestauracion.class);verify(historial,times(2)).save(cap.capture());
   assertEquals(List.of("Primera nota","Segunda nota"),cap.getAllValues().stream().map(HistorialRestauracion::getComentario).toList());
   for(var h:cap.getAllValues()){assertSame(actual,h.getEstadoAnterior());assertSame(actual,h.getEstadoNuevo());assertSame(u,h.getUsuario());assertFalse(h.getEsAutomatico());}
   verify(rest,never()).save(any());verify(r,never()).setEstadoActual(any());verify(r,never()).setFechaLlegadaTienda(any());verify(r,never()).setFechaEntrega(any());verify(r,never()).setFechaDevolucion(any());
   assertThrows(IllegalArgumentException.class,()->svc.agregarComentario(1L,"  ",7L,List.of()));
 }
 @Test void devueltoTallerConGuiaOpcionalUsaServicioDeAsociacion(){
   var anterior=mock(EstadoRestauracion.class);var nuevo=mock(EstadoRestauracion.class);var r=mock(Restauracion.class);var u=mock(Usuario.class);
   when(rest.bloquearAzoe(1L)).thenReturn(Optional.of(r));when(r.getEstadoActual()).thenReturn(anterior);when(anterior.getId()).thenReturn(1L);when(nuevo.getId()).thenReturn(4L);when(anterior.getNombre()).thenReturn("Borrador");when(nuevo.getNombre()).thenReturn("Devuelto Taller");
   when(usuarios.findById(7L)).thenReturn(Optional.of(u));when(estados.findById(4L)).thenReturn(Optional.of(nuevo));when(historial.save(any(HistorialRestauracion.class))).thenAnswer(i->i.getArgument(0));
   doReturn(RestauracionDetalleDTO.builder().id(1L).build()).when(svc).obtenerDetalle(1L);
   doNothing().when(svc).asignarGuia(List.of(1L),"000123",null,7L);
   svc.cambiarEstado(1L,CambiarEstadoRequestDTO.builder().idEstadoNuevo(4L).numeroGuia("000123").comentario("Devuelto").build(),7L,List.of());
   verify(svc).asignarGuia(List.of(1L),"000123",null,7L);verify(r).setEstadoActual(nuevo);verify(r).setFechaDevolucion(any(LocalDateTime.class));
 }
}
