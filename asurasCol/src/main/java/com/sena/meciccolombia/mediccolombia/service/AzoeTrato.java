package com.sena.meciccolombia.mediccolombia.service;
import java.util.Locale;
public final class AzoeTrato {
 private AzoeTrato(){}
 public static final String CLAVE="azoe_trato", SISTEMA="system";
 public static String validarAlias(String valor){
   if(valor==null)throw new IllegalArgumentException();
   String n=valor.strip().replaceAll(" +"," ");
   if(!n.matches("(?=.*\\p{L})[\\p{L}\\p{M}\\p{N} .’'_-]{1,60}"))throw new IllegalArgumentException();
   return n;
 }
 public static String guardarAlias(String valor){return "alias:"+validarAlias(valor);}
 public static boolean elegido(String valor){
   if(SISTEMA.equals(valor))return true;
   if(valor==null||!valor.startsWith("alias:"))return false;
   try{validarAlias(valor.substring(6));return true;}catch(IllegalArgumentException e){return false;}
 }
 public static String nombre(String preferencia,String sistema){
   if(elegido(preferencia)&&preferencia.startsWith("alias:"))return preferencia.substring(6);
   if(sistema==null||sistema.isBlank())return "";
   String n=sistema.strip();Locale es=Locale.forLanguageTag("es-CO");
   if(!n.equals(n.toUpperCase(es)))return n;
   StringBuilder b=new StringBuilder();
   for(String palabra:n.toLowerCase(es).split("\\s+")){
      if(palabra.isEmpty())continue;
      if(b.length()>0)b.append(' ');
      int primero=palabra.codePointAt(0);
      b.appendCodePoint(Character.toTitleCase(primero)).append(palabra.substring(Character.charCount(primero)));
   }
   return b.toString();
 }
}
