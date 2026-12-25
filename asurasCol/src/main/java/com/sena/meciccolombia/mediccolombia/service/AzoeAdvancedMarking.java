package com.sena.meciccolombia.mediccolombia.service;

import java.time.*;
import java.util.regex.*;
import com.sena.meciccolombia.mediccolombia.service.AzoeQueryContract.Period;
import static com.sena.meciccolombia.mediccolombia.service.AzoeQueryContract.*;
import static com.sena.meciccolombia.mediccolombia.service.AzoeLenguaje.tiene;

/** Bounded commercial read grammar; no write actions or chat-supplied store IDs. */
final class AzoeAdvancedMarking {
    private AzoeAdvancedMarking(){}
    private static final String PREFIX="(?:(?:compara(?:r|me)?|consulta(?:r|me)?|muestrame|dime|agrupa|desglosa|calcula) )?(?:(?:el|la|los|las) )?";
    private static final Pattern COUNT=Pattern.compile("^"+PREFIX+"(?:(?:cuantas|cuantas fueron las|cantidad de|total de|numero de) )?marcaciones(?:\\s+|$)");
    private static final Pattern SALES=Pattern.compile("^"+PREFIX+"(?:cuanto (?:vendimos|vendi|se vendio|hemos vendido|facturamos)|cuanto (?:fue|es) (?:la venta|el total de ventas)|(?:total de |importe de )?ventas?|ingresos por marcaciones)(?:\\s+|$)");
    private static final Pattern BUDGET=Pattern.compile("^"+PREFIX+"(?:(?:cual es|cual fue|cuanto es|cuanto fue) (?:el )?)?presupuestos?(?: de marcaciones)?(?:\\s+|$)");
    private static final Pattern FULFILL=Pattern.compile("^"+PREFIX+"(?:cumplimiento(?: del presupuesto)?|avance(?: del presupuesto)?|como vamos|como voy)(?:\\s+|$)");
    private static final Pattern GROUPING=Pattern.compile("\\b(?:agrupad[oa]s? |desglosad[oa]s? )?por (dia|semana|mes)\\b");
    private static final Pattern COMPARATOR=Pattern.compile("^(.*) (?:con|contra|frente a|frente al|versus|vs\\.?) (.+)$");
    private static final String FEATURE="entre|desde|hasta|del? [0-9]+|de (?:hoy|ayer|anteayer|manana) al?|ultimos [0-9]+ dias|por dia|por semana|por mes|por estado|por asesor|compara\\w*|contra|versus|frente a|frente al|vs|ano|anual|comercial|comerciales|calendario|(?:enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre) (?:de )?[0-9]{4}";
    private static final String OTHER="restauraci\\w*|spv|cliente\\w*|guias?|garantia|historial|documento";
    private static final String WRITE="registra|registrar|guarda|guardar|modifica|modificar|cambia|cambiar|actualiza|actualizar|elimina|eliminar|borra|borrar|asigna|asignar";
    private static final String UNSUPPORTED="calendario|asesor\\w*|facturas?|mis|mias|mios|por mi|individual|personal|otra tienda|todas las tiendas|tiendas|estado|proye\\w*|falt\\w*|necesit\\w*|equivalencias?|equivale[n]?|convierte|conversion|110|100";
    private static final Pattern TYPE=Pattern.compile("\\b(?:solo (?:tipo )?[ab]|por tipo [ab]|tipo [ab]|ambos tipos|los dos tipos|todos los tipos|sin filtrar tipo)\\b");
    record Request(Query query,Period baseline,ComparisonMode comparison,boolean fulfillment){}
    record Parsed(Request request,String error){}
    private record Head(Metric metric,boolean fulfillment,int end){}
    private static Head head(String n){
        Matcher m=FULFILL.matcher(n);if(m.find())return new Head(Metric.MARKINGS_BUDGET,true,m.end());
        m=BUDGET.matcher(n);if(m.find())return new Head(Metric.MARKINGS_BUDGET,false,m.end());
        m=SALES.matcher(n);if(m.find())return new Head(Metric.MARKINGS_SALES,false,m.end());
        m=COUNT.matcher(n);if(m.find())return new Head(Metric.MARKINGS_COUNT,false,m.end());
        return null;
    }
    private static String fold(String text){return AzoeAdvancedRestoration.fold(text);}
    private static boolean follows(String n){return n.matches("^(?:y|ahora|entonces|tambien|solo|compara(?:r|me)?)\\b.*");}
    static boolean candidate(String original,Request prior){
        String n=fold(original);
        if(tiene(n,WRITE))return false;
        if(tiene(n,"falt\\w*|necesit\\w*|debo|deberia|requiero|ritmo|equival\\w*|convert\\w*|proye\\w*")&&
           !tiene(n,"entre|desde|hasta|ultimos [0-9]+ dias|compara\\w*|ano|comercial|comerciales"))return false;
        if(head(n)!=null&&tiene(n,FEATURE))return true;
        return prior!=null&&follows(n)&&!tiene(n,OTHER)&&
            tiene(n,FEATURE+"|hoy|ayer|anteayer|manana|semana pasada|semana anterior|esta semana|este mes|mes pasado|mes anterior|tipo a|tipo b|solo a|solo b|ambos tipos|ambos|ventas?|marcaciones|presupuesto|cumplimiento");
    }
    static Parsed parse(String original,LocalDate today,Request prior){
        String n=fold(original);
        boolean follow=prior!=null&&follows(n)&&head(n)==null;
        if(follow)n=n.replaceFirst("^(?:y|ahora|entonces|tambien) +","");
        if(tiene(n,OTHER+"|"+UNSUPPORTED+"|"+WRITE))
            return error("Las consultas avanzadas son de la tienda activa, por fecha y tipo A/B. Para asesores, otras tiendas, proyecciones o metas especiales usa su consulta específica; para fechas calendario indica dos días exactos.");
        boolean full=tiene(n,"periodos completos|periodos cerrados");
        boolean equal=tiene(n,"dias equivalentes|dias terminados|dias completos equivalentes");
        if(full&&equal)return error("Elige periodos completos o días equivalentes, no ambos.");
        n=n.replaceAll("\\b(?:por |a |en |con )?(?:periodos completos|periodos cerrados|dias completos equivalentes|dias equivalentes|dias terminados)\\b"," ").replaceAll("\\s+"," ").strip();
        boolean comparison=tiene(n,"compara\\w*|contra|versus|frente a|frente al|vs");
        Group group=follow?prior.query().group():Group.NONE;
        Matcher g=GROUPING.matcher(n);if(g.find()){
            group=switch(g.group(1)){case "dia"->Group.DAY;case "semana"->Group.WEEK;default->Group.MONTH;};
            n=remove(n,g.start(),g.end());
            if(GROUPING.matcher(n).find())return error("Elige un único desglose por día, semana o mes.");
        }
        Head h=head(n);
        if(h==null&&!follow)return error("Indica si buscas cantidad de marcaciones, ventas, presupuesto o cumplimiento.");
        Metric metric=h==null?prior.query().metric():h.metric();
        boolean fulfillment=h==null?prior.fulfillment():h.fulfillment();
        if(h!=null)n=n.substring(h.end()).strip();
        else if(follow&&comparison)n=n.replaceFirst("^compara(?:r|me)?(?:\\s+|$)","");
        MarkType type=follow?((MarkingFilters)prior.query().filters()).type():MarkType.ALL;
        if(comparison){Matcher cmp=COMPARATOR.matcher(n);if(cmp.matches()&&TYPE.matcher(cmp.group(2)).find())return error("Indica el tipo A/B antes de los dos periodos para aplicar ese filtro a ambos.");}
        Matcher tm=TYPE.matcher(n);MarkType specified=null;
        while(tm.find()){
            String term=tm.group();MarkType t=term.endsWith(" a")?MarkType.A:term.endsWith(" b")?MarkType.B:MarkType.ALL;
            if(specified!=null&&specified!=t)return error("Selecciona tipo A, tipo B o ambos tipos.");specified=t;
        }
        if(specified!=null){type=specified;n=tm.replaceAll(" ").replaceAll("\\s+"," ").strip();}
        if(n.equals("ambos")){type=MarkType.ALL;n="";}
        n=n.replaceAll("\\bde la tienda(?: activa)?\\b"," ").replaceAll("\\bcomercial(?:es)?\\b"," ").replaceAll("\\s+"," ").strip();
        try{
            String right=null;
            if(comparison){
                if(group!=Group.NONE)return error("Haz primero la comparación o el desglose; no ambos a la vez.");
                Matcher cmp=COMPARATOR.matcher(n);
                if(!cmp.matches())return error("Indica dos periodos: Compara ventas este mes con el mes pasado.");
                n=cmp.group(1).strip();right=cmp.group(2).strip();
            }
            var t=AzoeAdvancedRestoration.time(n,today,Basis.COMMERCIAL);
            Period period=t!=null?t.period():follow?prior.query().period():null;
            if(period==null)return error("Indica el periodo, por ejemplo este mes comercial o desde ayer hasta hoy.");
            String remainder=t==null?n:remove(n,t.start(),t.end());
            if(!clean(remainder).isEmpty())return error("No pude resolver todos los filtros. Usa una fecha, intervalo, tipo A/B o único desglose.");
            Period baseline=null;ComparisonMode mode=null;
            if(comparison){
                var bt=AzoeAdvancedRestoration.time(right,today,Basis.COMMERCIAL);
                if(bt==null||!clean(remove(right,bt.start(),bt.end())).isEmpty())return error("El segundo periodo debe ser una fecha o intervalo sin otros filtros.");
                baseline=bt.period();
                if(period.grain()!=baseline.grain()||period.equals(baseline))return error("Compara dos periodos diferentes del mismo tipo.");
                mode=metric==Metric.MARKINGS_BUDGET?ComparisonMode.COMPLETE_PERIODS:full?ComparisonMode.COMPLETE_PERIODS:equal?ComparisonMode.EQUAL_COMPLETED_DAYS:
                    observe(period,today).coverage()==Coverage.COMPLETE&&observe(baseline,today).coverage()==Coverage.COMPLETE?ComparisonMode.COMPLETE_PERIODS:ComparisonMode.EQUAL_COMPLETED_DAYS;
            }else if(follow&&t==null&&prior.baseline()!=null){baseline=prior.baseline();mode=prior.comparison();}
            else if(full||equal)return error("Indica dos periodos para elegir un modo de comparación.");
            if(baseline!=null&&group!=Group.NONE)return error("Consulta el desglose sin una comparación activa.");
            if(metric==Metric.MARKINGS_BUDGET&&(period.grain()!=Grain.WEEK&&period.grain()!=Grain.MONTH&&period.grain()!=Grain.YEAR||type!=MarkType.ALL||group==Group.DAY))
                return error("El presupuesto es una meta de semanas comerciales completas, sin filtro A/B ni desglose diario. Consulta una semana, mes o año comercial.");
            if(fulfillment&&baseline!=null)return error("Consulta el cumplimiento de un periodo a la vez; puedes comparar ventas o presupuestos por separado.");
            if(metric==Metric.MARKINGS_BUDGET&&baseline!=null&&(equal||mode!=ComparisonMode.COMPLETE_PERIODS))
                return error("Compara metas completas planificadas, no presupuestos por días equivalentes.");
            return new Parsed(new Request(new Query(metric,period,new MarkingFilters(type),group,null),baseline,mode,fulfillment),null);
        }catch(DateTimeException|IllegalArgumentException ex){return error("Revisa ambas fechas en orden, con año cuando son exactas, y máximo 371 días.");}
    }
    private static String remove(String n,int a,int b){return (n.substring(0,a)+" "+n.substring(b)).replaceAll("\\s+"," ").strip();}
    private static String clean(String n){return n.replaceAll("^[ ,.;]+|[ ,.;]+$","").replaceAll("^(?:(?:de|del|en|durante|para|el|la|los|las|registradas|realizadas|vendidas|hicimos|vendimos|he hecho|he realizado|he vendido|hice|realice|se realizaron|se registraron|se vendieron|hay|hubo)\\b\\s*)+","").replaceAll("\\s+(?:de|del|en|durante|para|el|la)$","").strip();}
    private static Parsed error(String s){return new Parsed(null,s);}
}
