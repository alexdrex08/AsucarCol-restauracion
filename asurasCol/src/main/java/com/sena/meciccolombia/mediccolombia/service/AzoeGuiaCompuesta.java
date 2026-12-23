package com.sena.meciccolombia.mediccolombia.service;

import java.util.regex.Pattern;

/** Explicit shared guide clause. Free text inside quotes is never interpreted as a field. */
final class AzoeGuiaCompuesta {
    private AzoeGuiaCompuesta(){}
    static final Pattern OBS=Pattern.compile("(?iu)\\b(?:sin observaci[oó]n(?:es)?|sin comentarios?|(?:con (?:la )?)?(?:observaci[oó]n(?:es)?|comentario)(?: de)?\\s+)");
    private static final Pattern GUIDE=Pattern.compile(
        "(?iu)(?:[,;]\\s*|\\s+(?:y|e)\\s+|\\s+con\\s+)(?:con\\s+)?(?:el\\s+)?(?:n[uú]mero\\s+de\\s+)?gu[ií]a(?:\\s*[:=]\\s*|\\s+)([A-Za-z0-9-]{1,50})[.!]?\\s*$");
    record Partes(String comando,String guia,boolean conflicto){}
    private static boolean fueraDeComillas(String texto,int fin){
        boolean rectas=false,curvas=false;
        for(int i=0;i<fin;i++){
            char c=texto.charAt(i);
            if(c=='"'&&!curvas)rectas=!rectas;
            else if(c=='“'&&!rectas)curvas=true;
            else if(c=='”'&&!rectas)curvas=false;
        }
        return !rectas&&!curvas;
    }
    private static Partes finalGuia(String raw){
        var m=GUIDE.matcher(raw);
        while(m.find()){
            String numero=m.group(1);
            if(fueraDeComillas(raw,m.start())&&numero.chars().anyMatch(Character::isDigit))
                return new Partes(raw.substring(0,m.start()).stripTrailing(),numero,false);
        }
        return new Partes(raw,null,false);
    }
    static Partes separar(String raw){
        var cola=finalGuia(raw);
        String limpio=cola.comando();
        var obs=OBS.matcher(limpio);
        if(!obs.find())return new Partes(limpio,cola.guia(),cola.guia()!=null&&finalGuia(limpio).guia()!=null);
        String prefijo=limpio.substring(0,obs.start()).stripTrailing();
        // Only remove a linking conjunction if it actually links a recognized guide to OBS.
        var antes=finalGuia(prefijo.replaceFirst("(?iu)\\s+(?:y|e)$",""));
        if(antes.guia()==null)return new Partes(limpio,cola.guia(),cola.guia()!=null&&finalGuia(limpio).guia()!=null);
        String marca=limpio.substring(obs.start());
        String comando=antes.comando()+(marca.matches("(?isu)^(?:con|sin)\\s+.*")?" ":" con ")+marca;
        return new Partes(comando,antes.guia(),cola.guia()!=null||finalGuia(antes.comando()).guia()!=null);
    }
}
