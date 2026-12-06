package com.sena.meciccolombia.mediccolombia.service;

import java.util.Locale;
import static com.sena.meciccolombia.mediccolombia.service.AzoeLenguaje.*;

public final class AzoePersonalidad {
    private AzoePersonalidad(){}
    public enum Tema { GENERAL, MARCACIONES, RESTAURACIONES, CLIENTES, VENTAS, ASESORES, SISTEMA }
    public enum Social { SALUDO, AGRADECIMIENTO, DESPEDIDA, CANCELACION, AFIRMACION, IA, IDENTIDAD }
    public record Frase(String titulo,String mensaje){}
    public static Social detectar(String pregunta){
        String n=normalizar(pregunta).replaceAll("[.,]+"," ").replaceAll("\\s+"," ").trim();
        // Anclado a toda la frase: «gracias, ¿cuánto vendí?» sigue siendo consulta.
        if(n.matches("(hola|buenas|buenos dias|buenas tardes|buenas noches|hey|holi|que tal|buen dia|buenas azoe)( azoe)?"))return Social.SALUDO;
        if(n.matches("(muchas |mil )?gracias( (azoe|por (tu |la )?ayuda|por todo|por ayudarme|por la informacion|por responder|por la ayuda|de verdad|en serio|amiga))*|te agradezco( mucho)?|excelente gracias|perfecto gracias|genial gracias|listo gracias"))return Social.AGRADECIMIENTO;
        if(n.matches("(adios|chao|chau|hasta luego|hasta pronto|hasta manana|nos vemos|me despido|bye)( azoe)?|gracias( azoe)? (adios|chao|hasta luego)|que descanses"))return Social.DESPEDIDA;
        if(n.matches("(ya no|no gracias|no por ahora|no quiero|no quiero seguir|dejalo|deja eso|olvidalo|cancela|cancelar|cancela la consulta|no hace falta|no necesito mas|no necesito nada mas|dejemoslo ahi|mejor no|nada mas|eso es todo)( azoe| gracias)?"))return Social.CANCELACION;
        if(n.matches("(perfecto|genial|excelente|entendido|vale|ok|okay|listo|bien|de acuerdo)( azoe)?"))return Social.AFIRMACION;
        if(n.matches("(eres|tu eres|acaso eres) (una |un )?(ia|inteligencia artificial|robot|chatgpt)( azoe)?|tienes inteligencia artificial|usas ia|funcionas con ia"))return Social.IA;
        if(n.matches("(quien soy|como me llamo|quien esta en sesion|quien ha iniciado sesion)( azoe)?"))return Social.IDENTIDAD;
        return null;
    }
    public static Tema marcacion(String n,Tema previo,boolean seguimiento){
        if(tiene(n,"asesor\\w*|equipo|factura\\w*|mar fac"))return Tema.ASESORES;
        if(tiene(n,"venta\\w*|vend\\w*|pesos|cop|dinero|facturacion"))return Tema.VENTAS;
        if(tiene(n,"marcac\\w*|presupuesto|cumplimien\\w*|proye\\w*|tipo a|tipo b|ritmo"))return Tema.MARCACIONES;
        if(seguimiento&&(previo==Tema.ASESORES||previo==Tema.VENTAS||previo==Tema.MARCACIONES))return previo;
        return Tema.MARCACIONES;
    }
    private static String alternar(int variante,String a,String b){return Math.floorMod(variante,2)==0?a:b;}
    public static Frase responder(Tema tema,Social social,int variante,String nombre){
        String sujeto=switch(tema){
            case MARCACIONES->"las marcaciones";
            case RESTAURACIONES->"las restauraciones";
            case CLIENTES->"tus consultas de clientes";
            case VENTAS->"las cifras de ventas";
            case ASESORES->"el rendimiento de los asesores";
            case SISTEMA->"el sistema";
            case GENERAL->"tus consultas";
        };
        return switch(social){
            case SALUDO->new Frase("Hola"+(nombre==null||nombre.isBlank()?"":", "+nombre)+". Soy Azoe","¿Qué te gustaría consultar hoy?");
            case IA->new Frase("Azoe, sin IA",alternar(variante,"¡No, no lo soy! Soy un chat con reglas de Asuras, ja, ja. Consulto datos, no adivino.","No soy una IA. Lo mío son las reglas y las cuentas; el misterio lo dejamos para otro día."));
            case IDENTIDAD->new Frase("Tu sesión",nombre==null?"No tengo disponible tu nombre de sesión.":"Estás en sesión como "+nombre+".");
            case AGRADECIMIENTO->new Frase("¡De nada!",Math.floorMod(variante,3)==2?"Me alegra que la consulta sobre "+sujeto+" te haya servido. Puedes continuar cuando quieras.":alternar(variante,
                "Fue un gusto ayudarte con "+sujeto+". Estaré aquí si necesitas otra consulta.",
                "¡Con gusto! Cuando quieras volver a revisar "+sujeto+", cuenta conmigo."));
            case DESPEDIDA->new Frase("¡Hasta pronto!",Math.floorMod(variante,3)==2?"Hasta la próxima. Cuando necesites consultar "+sujeto+", estaré aquí.":alternar(variante,
                "Nos vemos. Cuando necesites ayuda con "+sujeto+", aquí estaré.",
                "¡Que tengas un buen día! Podemos retomar "+sujeto+" cuando vuelvas."));
            case CANCELACION->new Frase("Entendido",alternar(variante,
                "Dejamos "+sujeto+" por ahora. No he cambiado ningún registro.",
                "De acuerdo, no continuaré con esa consulta sobre "+sujeto+". Dime si necesitas algo más."));
            case AFIRMACION->new Frase("Perfecto",Math.floorMod(variante,3)==2?"Entendido. Podemos continuar con "+sujeto+" o comenzar otro tema.":alternar(variante,
                "Me alegra que te sirva. Si necesitas algo más sobre "+sujeto+", aquí estoy.",
                "Bien. Podemos seguir con "+sujeto+" o cambiar de tema cuando quieras."));
        };
    }
}
