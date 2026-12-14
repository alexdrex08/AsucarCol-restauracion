package com.sena.meciccolombia.mediccolombia.service;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import java.time.*;
class AzoeHotfixTest {
 @Test void interpretarSinModificarObservacion(){
   var b=AzoeHotfix.buscar("Ubica el psv 2790 y cambia el estado a tienda con observación Cliente recibe SPV 9999, ¡correctamente!");
   assertNotNull(b);assertEquals("spv",b.tipo());assertEquals("2790",b.numero());
   var c=AzoeContexto.cambio(b.resto());assertNotNull(c);assertEquals("tienda",c.destino());assertEquals("Cliente recibe SPV 9999, ¡correctamente!",c.observacion());
   assertEquals("cambia su estado a tienda con observación stdo",AzoeHotfix.corregirEstado("cambia su stdo a tienda con observación stdo"));
   assertFalse(AzoeHotfix.spv("123456"));assertNull(AzoeHotfix.buscar("cuantas restauraciones 2790"));
 }
 @Test void ambiguoCompuestoNoConsultaNiEscribeAntesDeElegir(){
   var rest=mock(IRestauracionService.class);var write=mock(AzoeEscrituras.class);
   var svc=new AzoeService(null,null,rest,null,null,null,new AzoeOperaciones(rest,write));
   var chat=new AzoeService.Conversacion();chat.identificar(7L,"Prueba");var hoy=LocalDate.of(2026,12,13);var mes=YearMonth.from(hoy);
   var r=svc.consultar(chat,"ubica 2790 y cambia el estado a tienda con observación Recibido",mes,null,hoy);
   assertEquals("¿Qué identificador es?",r.titulo());assertTrue(r.sugerencias().contains("SPV"));verifyNoInteractions(rest,write);
   when(rest.buscarPorSufijoSpv("2790")).thenReturn(java.util.List.of());
   r=svc.consultar(chat,"SPV",mes,null,hoy,null,true);
   assertEquals("Operación no ejecutada",r.titulo());verify(rest).buscarPorSufijoSpv("2790");verifyNoInteractions(write);
 }
 @Test void documentoNoSeConvierteEnCambioDeEstado(){
   var rest=mock(IRestauracionService.class);var write=mock(AzoeEscrituras.class);
   var svc=new AzoeService(null,null,rest,null,null,null,new AzoeOperaciones(rest,write));
   var chat=new AzoeService.Conversacion();chat.identificar(7L,"Prueba");var hoy=LocalDate.of(2026,12,13);var mes=YearMonth.from(hoy);
   svc.consultar(chat,"ubica 2790 y cambia el estado a tienda sin observación",mes,null,hoy);
   assertEquals("Identifica el registro",svc.consultar(chat,"Documento",mes,null,hoy).titulo());verifyNoInteractions(rest,write);
 }

 @Test void fechaAmbiguaConConsultaDeLecturaSolicitaFechaReal(){
   var rest=mock(IRestauracionService.class);var write=mock(AzoeEscrituras.class);
   var svc=new AzoeService(null,null,rest,null,null,null,new AzoeOperaciones(rest,write));
   var chat=new AzoeService.Conversacion();chat.identificar(7L,"Prueba");var hoy=LocalDate.of(2026,12,13);var mes=YearMonth.from(hoy);
   assertEquals("¿Qué identificador es?",svc.consultar(chat,"ubica 1212 y cuantas marcaciones hice",mes,null,hoy).titulo());
   var r=svc.consultar(chat,"Fecha",mes,null,hoy);
   assertTrue(r.pedirFecha());verifyNoInteractions(rest,write);
   assertTrue(AzoeHotfix.lecturaCliente("muestra sus restauraciones"));
   assertFalse(AzoeHotfix.lecturaCliente("cambia su estado a tienda"));
   assertEquals("13",AzoeHotfix.buscar("ubica 13").numero());
 }
}
