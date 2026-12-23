package com.sena.meciccolombia.mediccolombia.service;
import java.util.regex.Pattern;
import static com.sena.meciccolombia.mediccolombia.service.AzoeLenguaje.normalizar;
/** Only explicit location of a named person; no external name dictionary. */
final class AzoeNombreHotfix {
 private static final Pattern UBICAR=Pattern.compile("^(?:ubica(?:r|me)?|localiza(?:r|me)?)(?: a)? (.+)$");
 private static final Pattern CLIENTE=Pattern.compile("^(?:(?:el|la|al) )?cliente (.+)$");
 record Candidato(String nombre,boolean explicito){}
 static Candidato interpretar(String q){
   String n=normalizar(q).replaceFirst("[?!.,]+$","").strip();
   var m=UBICAR.matcher(n);if(!m.matches())return null;
   String texto=m.group(1);var c=CLIENTE.matcher(texto);boolean explicito=c.matches();if(explicito)texto=c.group(1);
   if(texto.length()<3||texto.length()>80||!texto.matches("[a-z]+(?: [a-z]+){0,5}")||
      texto.matches(".*\\b(?:spv|psv|documento|cedula|identificacion|restauracion(?:es)?|estado|guia|historial|ventana(?:s)?|clientes?|hoy|ayer|fecha|cambia\\w*|anota\\w*|anotacion|tienda|garantia|marcaciones|todos|todas|y|o|configuracion|inicio|dashboard|perfil|reportes)\\b.*"))return null;
   return new Candidato(texto,explicito);
 }
}
