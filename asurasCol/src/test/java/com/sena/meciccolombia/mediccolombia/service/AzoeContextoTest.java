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
   for(String q:java.util.List.of("cambia estado SPV 2789 a tienda","cambia estado a tienda y entregado","cambia estado a tienda de todos","cambia estado a tienda con observación recibido","cuantas restauraciones hay","cambia estado a tienda 2789"))assertNull(AzoeContexto.cambio(q),q);
   assertTrue(AzoeContexto.lectura("¿Cuál es su estado actual?"));assertTrue(AzoeContexto.lectura("ver su historial"));
   assertFalse(AzoeContexto.lectura("¿Cuántas restauraciones están en tienda?"));
 }
}
