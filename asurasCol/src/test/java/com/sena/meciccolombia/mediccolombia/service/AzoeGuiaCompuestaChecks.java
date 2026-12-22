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
        split(base+" con guía AB-1234 y observación Se Envía producto",base+" observación Se Envía producto","AB-1234");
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
        return count;
    }
    public static void main(String[] args){System.out.println(new AzoeGuiaCompuestaChecks().run()+" comprobaciones de guía compuesta correctas.");}
}
