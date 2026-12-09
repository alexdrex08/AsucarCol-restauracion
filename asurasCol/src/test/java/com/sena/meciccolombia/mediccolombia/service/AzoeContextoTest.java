package com.sena.meciccolombia.mediccolombia.service;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
class AzoeContextoTest {
 @Test void expansionSingular(){
   for(String q:java.util.List.of("cambia estado a tienda","cámbiale el estado a tienda","ahora cambia su estado a tienda","cambia el estado de esa restauración a tienda")){
     var c=AzoeContexto.cambio(q);
     assertNotNull(c,q);assertEquals("cambiar estado SPV 5394000002789 a tienda",AzoeContexto.expandir(c,"5394000002789"));
   }
   assertThrows(IllegalArgumentException.class,()->AzoeContexto.expandir(AzoeContexto.cambio("cambia estado a tienda"),"2789"));
 }
 @Test void noConfundirLotesNiConsultas(){
   for(String q:java.util.List.of("cambia estado SPV 2789 a tienda","cambia estado a tienda y entregado","cambia estado a tienda de todos","cuantas restauraciones hay","cambia estado a tienda 2789"))assertNull(AzoeContexto.cambio(q),q);
   assertTrue(AzoeContexto.lectura("¿Cuál es su estado actual?"));assertTrue(AzoeContexto.lectura("ver su historial"));
   assertFalse(AzoeContexto.lectura("¿Cuántas restauraciones están en tienda?"));
 }
 @Test void comentarioLiteralSeparadoDelAlcance(){
   String nota="Cliente insatisfecho, aún así recibe producto. Ref. SPV 9999, todos los accesorios y 2026.";
   var c=AzoeContexto.cambio("cambiar estado a entregado con observación "+nota);
   assertNotNull(c);assertEquals("entregado",c.destino());assertTrue(c.observacionDefinida());assertEquals(nota,c.observacion());
   assertEquals("cambiar estado SPV 5394000002789 a entregado",AzoeContexto.expandir(c,"5394000002789"));
   for(String q:java.util.List.of("Cámbialo a tienda con el comentario recibido","Cambia el estado del mismo a tienda con la observación de recibido","Actualiza su estado a tienda con observación recibido")){
     var x=AzoeContexto.cambio(q);assertNotNull(x,q);assertEquals("tienda",x.destino());assertEquals("recibido",x.observacion());
   }
   for(String q:java.util.List.of("Pásalo a tienda sin observación","cambia su estado a tienda sin comentarios","Cambia estado a tienda sin observaciones.")){
     var x=AzoeContexto.cambio(q);assertNotNull(x,q);assertTrue(x.observacionDefinida());assertNull(x.observacion());
   }
   assertFalse(AzoeContexto.cambio("cambia estado a tienda").observacionDefinida());
   assertNull(AzoeContexto.cambio("cambia estado a tienda con observación"));
   assertNull(AzoeContexto.cambio("cambia estado de todos a tienda con observación recibido"));
   assertNull(AzoeContexto.cambio("cambia estado SPV 2789 a tienda con observación recibido"));
 }
}
