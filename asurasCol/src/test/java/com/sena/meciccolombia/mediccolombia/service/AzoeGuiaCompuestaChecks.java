package com.sena.meciccolombia.mediccolombia.service;
import java.util.Objects;
final class AzoeGuiaCompuestaChecks {
 private int n;
 private void check(boolean b,String label){if(!b)throw new AssertionError(label);n++;}
 private void partes(String q,String cmd,String guia){var p=AzoeGuiaCompuesta.separar(q);check(Objects.equals(cmd,p.comando()),q+" comando "+p.comando());check(Objects.equals(guia,p.guia()),q+" guía");check(!p.conflicto(),q+" conflicto");}
 int run(){
   String cmd="Cambia SPV 1234, 1235 y 1236 a Garantía", obs=" con observación Se envía producto";
   for(String x:new String[]{" y número de guía "," y numero de Guia "," y guía ",", guía: ","; guía="," con guía "})partes(cmd+obs+x+"001234",cmd+obs,"001234");
   partes(cmd+" con guía AB-1234 y observación Se envía producto",cmd+obs,"AB-1234");
   partes(cmd+" con guía 001234"+obs,cmd+obs,"001234");
   partes(cmd+" sin observaciones y guía 001234",cmd+" sin observaciones","001234");
   partes(cmd+" con guía 001234",cmd,"001234");
   partes(cmd+" con observación \"se informa guía 1234 y guía 5678\"",cmd+" con observación \"se informa guía 1234 y guía 5678\"",null);
   partes(cmd+" con observación “se informa guía 1234 y guía 5678”",cmd+" con observación “se informa guía 1234 y guía 5678”",null);
   check(AzoeGuiaCompuesta.separar(cmd+obs+" y guía 1234 y guía 5678").conflicto(),"dos guías");
   for(String q:new String[]{"cambia su estado a garantía con observación Se envía producto y guía 001234","cambia su estado a garantía con guía 001234 y observación Se envía producto"}){
      var c=AzoeContexto.cambio(q);check(c!=null,q);check("garantia".equals(c.destino()),q+" destino");check("001234".equals(c.guia()),q+" guía");check("Se envía producto".equals(c.observacion()),q+" literal");check(!c.conflictoGuia(),q+" conflicto");
   }
   var c=AzoeContexto.cambio("cambia su estado a tienda con observación \"referencia y guía 1234\"");
   check(c!=null&&c.guia()==null&&"referencia y guía 1234".equals(c.observacion()),"referencia literal");
   check(AzoeContexto.cambio("cambia su estado a tienda con observación recibido y guía 1234").guia().equals("1234"),"guía tienda separada");
   check(AzoeContexto.cambio("cambia su estado a garantía").destino().equals("garantia"),"garantía contextual");
   var nota=AzoeAnotacion.interpretar("anota SPV 1234: Cliente informa guía 000123, SPV 9999.");
   check(nota!=null&&nota.spv().equals("1234")&&nota.texto().equals("Cliente informa guía 000123, SPV 9999."),"anotación explícita literal");
   check(AzoeAnotacion.interpretar("agrega una anotación Se recibió llamada").spv()==null,"anotación contextual");
   check(AzoeAnotacion.interpretar("anota SPV 1234 y 5678 cliente llamó")==null,"no inferir anotación por lote");
   check(AzoeAnotacion.interpretar("anota para todos cliente llamó")==null,"no ampliar el alcance");
   for(String nombre:new String[]{"Ubica Héctor","Ubica a Héctor","Localiza a Héctor"}){var candidato=AzoeNombreHotfix.interpretar(nombre);check(candidato!=null&&candidato.nombre().equals("hector")&&!candidato.explicito(),nombre);}
   check(AzoeNombreHotfix.interpretar("Ubica cliente Héctor").explicito(),"cliente explícito");
   check(AzoeNombreHotfix.interpretar("Ubica SPV 1234")==null,"no capturar SPV");
   return n;
 }
 public static void main(String[] args){System.out.println(new AzoeGuiaCompuestaChecks().run()+" comprobaciones correctas.");}
}
