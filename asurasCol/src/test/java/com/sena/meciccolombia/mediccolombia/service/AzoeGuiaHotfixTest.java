package com.sena.meciccolombia.mediccolombia.service;
import java.time.*;
import java.util.*;
import org.junit.jupiter.api.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import com.sena.meciccolombia.mediccolombia.web.dto.response.RestauracionResumenDTO;
class AzoeGuiaHotfixTest {
 private final IRestauracionService rest=mock(IRestauracionService.class);
 private final AzoeEscrituras write=mock(AzoeEscrituras.class);
 private final AzoeOperaciones ops=new AzoeOperaciones(rest,write);
 private final AzoeOperaciones.Flujo flujo=new AzoeOperaciones.Flujo();
 private final LocalDate hoy=LocalDate.of(2026,12,23);
 private final String spv="5394000001234";
 private final AzoeEscrituras.Estado e=new AzoeEscrituras.Estado(1L,spv,"Borrador",1L,false);
 @BeforeEach void setup(){
  var dto=RestauracionResumenDTO.builder().id(1L).numeroSpv(spv).build();
  when(rest.buscarPorSpv(spv)).thenReturn(Optional.of(dto));when(rest.buscarPorSufijoSpv("1234")).thenReturn(List.of(dto));
  when(rest.estadosAzoe()).thenReturn(List.of(new AzoeRecuento.Estado(1L,"Borrador"),new AzoeRecuento.Estado(2L,"Garantía"),new AzoeRecuento.Estado(3L,"Tienda"),new AzoeRecuento.Estado(4L,"Devuelto Taller")));
  when(write.estado(1L)).thenReturn(e);when(write.guias(1L)).thenReturn(List.of());
 }
 private AzoeService.Respuesta q(String s){return ops.procesar(flujo,s,7L,hoy,null);}
 private AzoeService.Respuesta contexto(String s){var c=AzoeContexto.cambio(s);assertNotNull(c);return ops.procesar(flujo,AzoeContexto.expandir(c,spv),7L,hoy,null,c);}
 @Test void garantiaContextual(){
  var r=contexto("cambia su estado a garantía con observación Recibido y guía 000123");
  assertEquals("Operación · confirmar",r.titulo());assertTrue(r.datos().stream().anyMatch(d->d.etiqueta().equals("Guía")&&d.valor().equals("000123")));assertTrue(r.datos().stream().anyMatch(d->d.etiqueta().equals("Observación")&&d.valor().equals("Recibido")));
  verify(write,never()).guardarLote(anyList(),anyLong(),anyString(),anyLong());
  String t=r.opciones().get(0).valor();assertEquals("Estado actualizado",q(t).titulo());
  verify(write).guardarLote(List.of(new AzoeEscrituras.FilaLote(e,List.of(),"Recibido","000123")),2L,"Garantía",7L);
  q(t);verify(write,times(1)).guardarLote(anyList(),anyLong(),anyString(),anyLong());
 }
 @Test void garantiaSinGuiaPideDato(){
  var r=contexto("cambia su estado a garantía sin observación");
  assertTrue(r.mensaje().contains("Falta guía"));r=q("guía 000123");assertEquals("Operación · confirmar",r.titulo());q("Cancelar operación");
  verify(write,never()).guardarLote(anyList(),anyLong(),anyString(),anyLong());
 }
 @Test void devolucionTallerGuiaOpcional(){
  var r=contexto("cambia su estado a devolución taller con guía AB-123 y observación Regreso");
  assertEquals("Operación · confirmar",r.titulo());q(r.opciones().get(0).valor());
  verify(write).guardarLote(List.of(new AzoeEscrituras.FilaLote(e,List.of(),"Regreso","AB-123")),4L,"Devuelto Taller",7L);
 }
 @Test void tiendaNoAbsorbeGuia(){
  assertEquals("Operación no ejecutada",contexto("cambia su estado a tienda con observación Recibido con guía 123456").titulo());
  verify(write,never()).guardarLote(anyList(),anyLong(),anyString(),anyLong());
  verify(write,never()).guardarEstado(any(),anyLong(),anyString(),nullable(String.class),anyLong());
 }
 @Test void guiaIdenticaNoDuplica(){
  when(write.guias(1L)).thenReturn(List.of("000123"));
  var r=contexto("cambia su estado a garantía sin observación y guía 000123");
  q(r.opciones().get(0).valor());verify(write).guardarLote(List.of(new AzoeEscrituras.FilaLote(e,List.of("000123"),null,null)),2L,"Garantía",7L);
 }
 @Test void guiaDiferenteBloquea(){
  when(write.guias(1L)).thenReturn(List.of("9999"));
  assertEquals("Operación no ejecutada",contexto("cambia su estado a garantía sin observación y guía 000123").titulo());
  verify(write,never()).guardarLote(anyList(),anyLong(),anyString(),anyLong());
 }
 @Test void loteNoConfundeGuiaConSpv(){
  var r=q("Cambia SPV 1234 a garantía con guía 0000123456789 y observación Enviado");
  assertEquals("Operación · confirmar",r.titulo());assertEquals(1,r.datos().size());
  verify(rest,never()).buscarPorSpv("0000123456789");q("Cancelar operación");
 }
}
