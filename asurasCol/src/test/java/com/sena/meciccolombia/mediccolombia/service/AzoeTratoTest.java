package com.sena.meciccolombia.mediccolombia.service;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
class AzoeTratoTest {
 @Test void nombreDeSistemaYAlias(){
   assertEquals("Administrador General",AzoeTrato.nombre(null,"ADMINISTRADOR GENERAL"));
   assertEquals("Ana María",AzoeTrato.nombre(AzoeTrato.SISTEMA,"Ana María"));
   assertEquals("TiVo",AzoeTrato.nombre(AzoeTrato.guardarAlias(" TiVo "),"ADMIN"));
   assertTrue(AzoeTrato.elegido(AzoeTrato.SISTEMA));
   assertFalse(AzoeTrato.elegido(""));
   assertThrows(IllegalArgumentException.class,()->AzoeTrato.guardarAlias("<script>"));
   assertThrows(IllegalArgumentException.class,()->AzoeTrato.guardarAlias("1234"));
 }
 @Test void conversacionNuevaConservaPreferencia(){
   var c=new AzoeService.Conversacion();c.identificar(1L,"ADMINISTRADOR GENERAL");c.trato("Tivo");
   assertEquals("¡Hola, Tivo!",c.vista().bienvenida().titulo());
   c.limpiar();assertEquals("¡Hola, Tivo!",c.vista().bienvenida().titulo());
   assertEquals("¿En qué trabajamos hoy?",c.vista().bienvenida().mensaje());
 }
}
