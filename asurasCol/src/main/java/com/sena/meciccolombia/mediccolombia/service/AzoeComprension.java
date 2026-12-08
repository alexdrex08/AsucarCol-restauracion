package com.sena.meciccolombia.mediccolombia.service;

import static com.sena.meciccolombia.mediccolombia.service.AzoeLenguaje.*;

/** Explicit Spanish paraphrases. No model, fuzzy identity matching or invented values. */
public final class AzoeComprension {
    private AzoeComprension(){}
    public static String reformular(String pregunta,String dominio){
        String n=normalizar(pregunta).replaceAll("[.,]+$","").trim();
        // Keep original dates, money, names and SPV intact unless this is an exact follow-up.
        if("recuento".equals(dominio)){
            if(n.matches("(?:y )?(?:solo |solamente )?(?:las |los )?(?:mias|mios|mis restauraciones|que hice yo|que registre yo)"))return "y solo mis restauraciones";
            if(n.matches("(?:y )?(?:las |los )?de todos(?: los usuarios)?|(?:y )?todo el equipo"))return "y de todos los usuarios";
            if(n.matches("(?:y )?(?:las |los )?(?:de |en )?(?:tienda|garantia|validacion|borrador|entregado|entregadas|finalizado|finalizadas|abandono|abandonadas|taller|devueltas)"))return "y "+n.replaceFirst("^y ","");
            if(n.matches("(?:y )?(?:hoy|ayer|anteayer|esta semana|semana pasada|este mes|mes pasado|este ano|ano pasado)"))return "y "+n.replaceFirst("^y ","");
            if(n.matches("(?:si )?(?:quiero verlas|enseñamelas|ensenamelas|muestrame todas|ver resultados|dame la lista|quiero ver la lista|muestrame los resultados)"))return "ver lista";
        }
        if("restauracion".equals(dominio)){
            if(n.matches("(?:y )?(?:quien la hizo|quien la subio|quien fue|quien la creo|quien la cargo|quien la ingreso)"))return "quien registro";
            if(n.matches("(?:y )?(?:cuando llego|cuando la recibieron|cuando la recibieron en tienda|fecha de llegada)"))return "cuando llego a tienda";
            if(n.matches("(?:y )?(?:cuando fue|cuando se hizo|cuando la crearon|cuando la registraron|cuando la subieron)"))return "fecha de creacion";
            if(n.matches("(?:y )?(?:como esta|como va|en que va|donde anda|en que estado esta|ya esta lista)"))return "estado actual";
            if(n.matches("(?:y )?(?:que paso antes|que ha pasado|que cambios tuvo|ver movimientos)"))return "historial";
            if(n.matches("(?:y )?(?:quien la entrego|quien hizo la entrega)"))return "quien entrego";
            if(n.matches("(?:y )?(?:cuando la entregaron|ya la entregaron|fecha de entrega)"))return "fecha de entrega";
        }
        if("cliente".equals(dominio)){
            if(n.matches("(?:y )?(?:cuantas tiene|cuantas ha hecho|cuantas le han hecho)"))return "cuantas restauraciones tiene";
            if(n.matches("(?:y )?(?:muestramelas|verlas|quiero verlas|dame la lista)"))return "muestrame las restauraciones";
            if(n.matches("(?:y )?(?:tiene numero|tiene celular|tiene telefono|hay telefono|tiene whatsapp)"))return "tiene telefono registrado";
            if(n.matches("(?:y )?(?:tiene email|tiene correo|hay correo)"))return "tiene correo registrado";
        }
        if("marcacion".equals(dominio)){
            if(n.matches("(?:y )?(?:solo |solamente |unicamente )?(?:las )?(?:de )?(?:tipo )?[ab]"))return "y solo "+n.charAt(n.length()-1);
            if(n.matches("(?:y )?(?:para (?:el )?|al |el )?(?:110|100)\\s*%?"))return "y para el "+(n.contains("110")?"110":"100")+"%";
            if(n.matches("(?:y )?(?:ambas|ambos|los dos tipos|las dos|sin filtrar tipo)"))return "y ambos tipos";
            if(n.matches("(?:y )?(?:hoy|ayer|anteayer|manana|esta semana|este mes|semana pasada|mes pasado)"))return "y "+n.replaceFirst("^y ","");
        }
        // Targeted synonym aliases: do not normalize arbitrary name tokens or identifiers.
        if(tiene(n,"cuantas|cuantos|cantidad|total|numero")&&tiene(n,"arreglos|reparaciones")&&!tiene(n,"precio|costo|pesos"))
            return pregunta.replaceAll("(?iu)\\b(?:arreglos|reparaciones)\\b","restauraciones");
        if(n.matches("^(?:cuanto dinero|cuanta plata|cuanto efectivo) (?:vendi|vendimos|llevo|llevamos|hice|hicimos|facture|facturamos)(?: .*)?$"))
            return pregunta.replaceFirst("(?iu)^(?:[¿¡]\\s*)?(?:cuánto dinero|cuanto dinero|cuánta plata|cuanta plata|cuánto efectivo|cuanto efectivo)\\s+(?:vendí|vendi|vendimos|llevo|llevamos|hice|hicimos|facturé|facture|facturamos)\\b","cuánto vendí");
        return pregunta;
    }
    public static boolean esContexto(String n){return n.matches("(?:de que estabamos hablando|que estabamos consultando|que tema estamos viendo|recuerdas de que hablabamos|cual es el contexto)");}
    public static boolean esCapacidad(String n){return n.matches("(?:que sabes hacer|en que me puedes ayudar|como funcionas|que eres|como me ayudas|dame ejemplos|que puedo preguntarte|que preguntas entiendes|eres inteligente)");}
}
