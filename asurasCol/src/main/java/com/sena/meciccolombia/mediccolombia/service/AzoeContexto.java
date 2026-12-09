package com.sena.meciccolombia.mediccolombia.service;
import java.util.regex.Pattern;
import static com.sena.meciccolombia.mediccolombia.service.AzoeLenguaje.normalizar;

/** Context is a candidate, not authorization. The operation still resolves the full SPV on the server. */
public final class AzoeContexto {
    private AzoeContexto(){}
    private static final Pattern CAMBIO=Pattern.compile("^(?:(?:ahora|entonces|luego|por favor) )*(?:cambia|cambiar|cambiale|cambialo|actualiza|modifica) (?:el |su )?estado(?: (?:de (?:la |esta |esa |misma )?restauracion|del mismo|de ese spv))?(?: a (.+))?$");
    public record Cambio(String destino){}
    public static boolean valido(String spv){return spv!=null&&spv.matches("[0-9]{10,13}");}
    public static Cambio cambio(String pregunta){
        String n=normalizar(pregunta).replaceAll("[.,]+$","").trim();
        var m=CAMBIO.matcher(n);
        if(!m.matches())return null;
        String d=m.group(1);
        // A single destination only; never expand a list, another SPV or inline observation into a batch.
        if(d!=null&&!d.matches("[a-z]+(?: [a-z]+){0,3}"))return null;
        if(d!=null&&d.matches(".*\\b(?:todos|todas|lote|varios|varias|spv|restauraciones|observacion|comentario|y|o)\\b.*"))return null;
        return new Cambio(d);
    }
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
