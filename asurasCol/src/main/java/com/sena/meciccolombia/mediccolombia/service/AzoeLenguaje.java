package com.sena.meciccolombia.mediccolombia.service;

import java.time.*;
import java.time.format.*;
import java.util.*;
import java.util.regex.*;

public final class AzoeLenguaje {
    private AzoeLenguaje(){}
    public static String normalizar(String s){return MarcacionIntenciones.normalizar(s);}
    public static boolean tiene(String s,String patron){return Pattern.compile("\\b(?:"+patron+")\\b").matcher(s).find();}
    public static boolean nombreEn(String pregunta,String nombre){
        if(nombre==null)return false;
        String n=normalizar(nombre);
        return !n.isBlank()&&Pattern.compile("(?<![a-z0-9])"+Pattern.quote(n)+"(?![a-z0-9])").matcher(pregunta).find();
    }
    public static boolean mismoNombre(String a,String b){return a!=null&&b!=null&&normalizar(a).equals(normalizar(b));}
    public static Integer opcion(String pregunta){
        String n=normalizar(pregunta).replaceFirst("^(la |el |opcion |numero )+","").trim();
        if(n.matches("[0-9]{1,2}"))return Integer.valueOf(n);
        return switch(n){
            case "primera","primero","uno"->1;case "segunda","segundo","dos"->2;
            case "tercera","tercero","tres"->3;case "cuarta","cuarto","cuatro"->4;
            case "quinta","quinto","cinco"->5;case "sexta","sexto","seis"->6;
            case "septima","septimo","siete"->7;case "octava","octavo","ocho"->8;
            case "novena","noveno","nueve"->9;case "decima","decimo","diez"->10;
            default->null;
        };
    }
    private static final List<String> MESES=List.of("enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre");
    public record Tiempo(LocalDate fecha,String error){}
    public static Tiempo tiempo(String texto,LocalDate hoy,LocalDate seleccion){
        String n=normalizar(texto);
        try{
            Matcher iso=Pattern.compile("\\b(\\d{4}-\\d{2}-\\d{2})\\b").matcher(texto);
            if(iso.find())return validar(LocalDate.parse(iso.group(1)));
            Matcher slash=Pattern.compile("\\b(\\d{1,2})/(\\d{1,2})(?:/(\\d{4}))?\\b").matcher(texto);
            if(slash.find())return validar(LocalDate.of(slash.group(3)==null?hoy.getYear():Integer.parseInt(slash.group(3)),Integer.parseInt(slash.group(2)),Integer.parseInt(slash.group(1))));
            Matcher natural=Pattern.compile("\\b(?:dia )?(\\d{1,2}) de ("+String.join("|",MESES)+")(?: de (\\d{4}))?\\b").matcher(n);
            if(natural.find())return validar(LocalDate.of(natural.group(3)==null?hoy.getYear():Integer.parseInt(natural.group(3)),MESES.indexOf(natural.group(2))+1,Integer.parseInt(natural.group(1))));
            if(tiene(n,"anteayer"))return validar(hoy.minusDays(2));
            if(tiene(n,"ayer"))return validar(hoy.minusDays(1));
            if(tiene(n,"manana"))return validar(hoy.plusDays(1));
            if(tiene(n,"hoy|este dia|el dia de hoy"))return validar(seleccion!=null&& !tiene(n,"hoy")?seleccion:hoy);
            if(seleccion!=null)return validar(seleccion);
            if(tiene(n,"ese dia|aquel dia|dia especifico"))return new Tiempo(null,"Selecciona la fecha que quieres consultar.");
            return new Tiempo(null,null);
        }catch(DateTimeException e){return new Tiempo(null,"Esa fecha no existe. Comprueba el día, mes y año.");}
    }
    private static Tiempo validar(LocalDate fecha){
        return fecha.getYear()<2000||fecha.getYear()>2100?new Tiempo(null,"Elige una fecha entre 2000 y 2100."):new Tiempo(fecha,null);
    }
}
