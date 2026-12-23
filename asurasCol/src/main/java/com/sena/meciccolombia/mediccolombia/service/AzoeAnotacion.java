package com.sena.meciccolombia.mediccolombia.service;
import java.util.regex.Pattern;
/** Bounded single-record intent; the rest is literal text, not another command. */
final class AzoeAnotacion {
 private static final String VERBO="(?:anota(?:r)?|registra(?:r)? (?:una |la )?anotaci[oó]n|agrega(?:r)? (?:una |la )?anotaci[oó]n|a[nñ]ade(?:r)? (?:una |la )?anotaci[oó]n)";
 private static final Pattern EXPLICITA=Pattern.compile("(?iu)^\\s*"+VERBO+"\\s+(?:(?:en|al|a|para)\\s+)?(?:el\\s+)?(?:spv|psv)\\s+([0-9]{4}|[0-9]{10,13})(?:\\s*[:;,]\\s*|\\s+)([\\s\\S]+)$");
 private static final Pattern CONTEXTO=Pattern.compile("(?iu)^\\s*"+VERBO+"(?:\\s*[:;,]\\s*|\\s+)([\\s\\S]+)$");
 private static final Pattern AMBIGUO=Pattern.compile("(?iu)^(?:(?:en|al|a|para)\\s+)?(?:el\\s+)?(?:spv|psv|restauraci[oó]n(?:es)?|todos|todas|lote|varios|varias)\\b.*");
 record Solicitud(String spv,String texto){}
 static boolean intento(String q){return Pattern.compile("(?iu)^\\s*"+VERBO+"(?:\\s|[:;,]|$)").matcher(q).find();}
 static Solicitud interpretar(String q){
   var m=EXPLICITA.matcher(q);
   if(m.matches()){
       String texto=m.group(2).strip();
       if(texto.matches("(?isu)^(?:[0-9]{4,13}\\b|(?:y|e)\\s+(?:spv\\s+)?[0-9]{4,13}\\b|(?:spv|psv)\\s+[0-9]).*"))return null;
       return new Solicitud(m.group(1),limpiar(texto));
   }
   m=CONTEXTO.matcher(q);
   if(!m.matches())return null;
   String t=m.group(1).strip();
   if(AMBIGUO.matcher(t).matches())return null;
   return new Solicitud(null,limpiar(t));
 }
 private static String limpiar(String t){
   t=t.strip();
   if(t.length()>=2&&((t.startsWith("\"")&&t.endsWith("\""))||(t.startsWith("“")&&t.endsWith("”"))))t=t.substring(1,t.length()-1).strip();
   return t;
 }
}
