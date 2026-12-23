package com.sena.meciccolombia.mediccolombia.service;
import java.util.regex.Pattern;
import static com.sena.meciccolombia.mediccolombia.service.AzoeLenguaje.normalizar;

/** Context is a candidate, not authorization. The operation still resolves the full SPV on the server. */
public final class AzoeContexto {
    private AzoeContexto(){}
    private static final Pattern CAMBIO=Pattern.compile("^(?:(?:ahora|entonces|luego|por favor) )*(?:cambia|cambiar|cambiale|cambialo|actualiza|actualizar|modifica|modificar|pasa|pasar) (?:el |su )?estado(?: (?:de (?:la |esta |esa |misma )?restauracion|del mismo|de ese spv))?(?: a (.+))?$");
    private static final Pattern CORTO=Pattern.compile("^(?:(?:ahora|entonces|luego|por favor) )*(?:cambialo|cambiala|pasalo|pasala|muevelo|muevela) a (.+)$");
    // Split the original text before normalization: digits, accents, punctuation and scope words in a note are data, not intent.
    private static final Pattern OBS=Pattern.compile("(?iu)\\s+(?:con\\s+(?:(?:la|el)\\s+)?(?:observaci[oó]n(?:es)?|comentarios?)(?:\\s+de)?\\s+([\\s\\S]+)|sin\\s+(?:observaci[oó]n(?:es)?|comentarios?)[.!]?)\\s*\\z");
    public record Cambio(String destino,boolean observacionDefinida,String observacion,String guia,boolean conflictoGuia){
        public Cambio(String destino,boolean observacionDefinida,String observacion){this(destino,observacionDefinida,observacion,null,false);}
    }
    public static boolean valido(String spv){return spv!=null&&spv.matches("[0-9]{10,13}");}
    public static Cambio cambio(String pregunta){
        if(pregunta==null)return null;
        var partes=AzoeGuiaCompuesta.separar(pregunta.strip());
        String comando=partes.comando();
        String observacion=null;boolean definida=false;
        var obs=OBS.matcher(comando);
        if(obs.find()){
            definida=true;observacion=obs.group(1)==null?null:obs.group(1).strip();
            if(observacion!=null){
                if(observacion.isBlank())return null;
                if((observacion.startsWith("\"")&&observacion.endsWith("\""))||(observacion.startsWith("“")&&observacion.endsWith("”")))observacion=observacion.substring(1,observacion.length()-1).strip();
                if(observacion.isBlank())return null;
            }
            comando=comando.substring(0,obs.start()).strip();
        }
        String n=normalizar(comando).replaceAll("[.,]+$","").trim();
        var m=CAMBIO.matcher(n);
        if(!m.matches()){m=CORTO.matcher(n);if(!m.matches())return null;}
        String d=m.group(1);
        // Only a singular target and destination may use the current SPV; all other scopes keep their existing routing.
        if(d!=null&&!d.matches("[a-z]+(?: [a-z]+){0,3}"))return null;
        if(d!=null&&d.matches(".*\\b(?:todos|todas|lote|varios|varias|spv|restauraciones|observacion|observaciones|comentario|comentarios|y|o|con|sin)\\b.*"))return null;
        return new Cambio(d,definida,observacion,partes.guia(),partes.conflicto());
    }
    /** Canonical command only; observation is passed separately to the existing single-record workflow. */
    public static String expandir(Cambio cambio,String spv){
        if(cambio==null||!valido(spv))throw new IllegalArgumentException("SPV no confirmado");
        return "cambiar estado SPV "+spv+(cambio.destino()==null?"":" a "+cambio.destino());
    }
    public static boolean lectura(String pregunta){
        String n=normalizar(pregunta).replaceAll("[?¿!.,]+","").trim();
        if(n.matches(".*\\b[0-9]{4,50}\\b.*"))return false;
        // Deliberately limited singular follow-ups; never capture totals, dates or customer searches.
        return n.matches("(?:(?:y|ahora|entonces) )?(?:(?:cual es )?(?:su |el )?estado(?: actual)?|(?:donde esta|como va|como esta|en que va|en que estado esta|donde anda)(?: la restauracion)?|(?:ver|muestra|muestrame|consulta|dime) (?:su |sus |el |las )?(?:historial|guias?|estado(?: actual)?|informacion|detalle)|(?:quien (?:la )?(?:registro|subio|creo|entrego|realizo el ultimo cambio de estado|hizo|cargo|ingreso)|cuando (?:se |la )?(?:registro|creo|entrego|llego(?: a tienda)?|recibieron(?: en tienda)?|registraron|entregaron))|cuantos dias lleva en tienda)(?: (?:de la misma restauracion|del mismo|de ese spv))?");
    }
}
