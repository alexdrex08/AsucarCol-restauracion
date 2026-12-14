package com.sena.meciccolombia.mediccolombia.service;
import java.util.regex.Pattern;
import static com.sena.meciccolombia.mediccolombia.service.AzoeLenguaje.normalizar;

/** Deliberately bounded grammar. Do not infer identity, scope, dates or write instructions. */
final class AzoeHotfix {
    private AzoeHotfix(){}
    private static final Pattern BUSCAR=Pattern.compile("(?iu)^\\s*(?:ubica(?:r|me)?|localiza(?:r|me)?|busca(?:r|me)?|consulta(?:r|me)?)\\s+(?:(?:el|la)\\s+)?(?:(spv|psv|documento|c[eé]dula|identificaci[oó]n)\\s+)?([0-9]{1,20})(?:\\s*(?:,\\s*|\\s+y\\s+|\\s+entonces\\s+)(.+))?\\s*[?!.]?\\s*$");
    record Busqueda(String tipo,String numero,String resto){}
    static Busqueda buscar(String original){
        var m=BUSCAR.matcher(original);
        if(!m.matches())return null;
        String tipo=m.group(1)==null?null:normalizar(m.group(1));
        if("psv".equals(tipo))tipo="spv";
        if(tipo!=null&&!tipo.equals("spv"))tipo="documento";
        return new Busqueda(tipo,m.group(2),m.group(3)==null?"":m.group(3).strip());
    }
    static String tipo(String original){
        String n=normalizar(original).trim();
        if(n.matches("spv|psv|restauracion"))return "spv";
        if(n.matches("documento|cedula|identificacion"))return "documento";
        if(n.equals("fecha"))return "fecha";
        if(n.equals("otro"))return "otro";
        return null;
    }
    static boolean spv(String n){return n.matches("[0-9]{4}|[0-9]{10,13}");}
    static String corregirEstado(String q){
        // Only the command prefix; never touch an observation's literal text.
        return q.replaceFirst("(?iu)^(\\s*(?:(?:ahora|entonces|luego|por favor)\\s+)*(?:cambia|cambiar|cambiale|actualiza|actualizar|modifica|modificar|pasa|pasar)\\s+(?:(?:el|su)\\s+)?)(?:stdo|estdo|estdao)\\b","$1estado");
    }
    static boolean lecturaCliente(String original){
        String n=normalizar(original).replaceAll("[.,]+$","").trim();
        return n.matches("(?:(?:dime|consulta|muestra|muestrame|ver|quiero ver) )?(?:(?:su|sus|el|la|las) )?(?:informacion|detalle|restauraciones|telefono(?: registrado)?|correo(?: registrado)?|contacto)")||
            n.matches("(?:(?:dime|consulta) )?(?:cuantas restauraciones tiene|tiene (?:telefono|correo|contacto)(?: registrado)?)");
    }
    static boolean posibleEscritura(String original){
        // Don't allow an unrecognized imperative to fall through to a read of "observación".
        String n=normalizar(original).trim();
        String verbo="(?:cambia(?:r|le|lo|la)?|actualiza(?:r)?|modifica(?:r)?|pasa(?:r|lo|la)?|mueve(?:lo|la)?|registra(?:r)?|guarda(?:r)?)";
        return n.matches("^(?:(?:ahora|entonces|luego|por favor) )*"+verbo+"\\b.*")||
            n.matches("^(?:ubica(?:r|me)?|localiza(?:r|me)?|busca(?:r|me)?|consulta(?:r|me)?)\\b.*\\b"+verbo+"\\b.*");
    }
}
