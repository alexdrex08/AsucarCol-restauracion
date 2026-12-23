package com.sena.meciccolombia.mediccolombia.service;

import java.util.Objects;

final class AzoeGuiaCompuestaChecks {
    private int count;
    private void check(boolean ok,String label){if(!ok)throw new AssertionError(label);count++;}
    private void split(String raw,String comando,String guia){
        var p=AzoeGuiaCompuesta.separar(raw);
        check(Objects.equals(comando,p.comando()),"command: "+raw);
        check(Objects.equals(guia,p.guia()),"guide: "+raw);
        check(!p.conflicto(),"unexpected conflict: "+raw);
    }
    int run(){
        String base="Cambia spv 1234, 1235, 1236 y 1237 a estado Garantía";
        String note=" con observación Se Envía producto";
        for(String tail:new String[]{" y numero de Guia 12345678901"," y número de guía 12345678901"," y guía 12345678901",", guía: 12345678901","; guía=12345678901"," con guía 12345678901."})
            split(base+note+tail,base+note,"12345678901");
        split(base+" con guía AB-1234 y observación Se Envía producto",base+" con observación Se Envía producto","AB-1234");
        split(base+" con guía 001234 con observación Se Envía producto",base+note,"001234");
        split(base+" sin observaciones y guía 12345678901",base+" sin observaciones","12345678901");
        split(base+" con guía 12345678901",base,"12345678901");
        split(base+" con observación \"Se Envía producto y número de guía 12345678901\"",base+" con observación \"Se Envía producto y número de guía 12345678901\"",null);
        split(base+" con observación “Se Envía producto y número de guía 12345678901”",base+" con observación “Se Envía producto y número de guía 12345678901”",null);
        split(base+" con observación \"Se Envía producto y número de guía 12345678901",base+" con observación \"Se Envía producto y número de guía 12345678901",null);
        split(base+" con observación \"Producto, SPV 9999 y guía 1234\" y guía 5678",base+" con observación \"Producto, SPV 9999 y guía 1234\"","5678");
        split(base+" con observación Consultar guía pendiente",base+" con observación Consultar guía pendiente",null);
        split(base+" con observación Cliente menciona número de guía 1234",base+" con observación Cliente menciona número de guía 1234",null);
        split(base+" con observación Cliente menciona y guía pendiente",base+" con observación Cliente menciona y guía pendiente",null);
        check(AzoeGuiaCompuesta.separar(base+note+" y guía 1234 y guía 5678").conflicto(),"two suffixes");
        check(AzoeGuiaCompuesta.separar(base+" con guía 1234"+note+" y guía 5678").conflicto(),"before and after");
        check(AzoeGuiaCompuesta.separar(base+" con guía 1234 y guía 5678").conflicto(),"two without note");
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
        return count;
    }
    public static void main(String[] args){System.out.println(new AzoeGuiaCompuestaChecks().run()+" comprobaciones de guía compuesta correctas.");}
}
