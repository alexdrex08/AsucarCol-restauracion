package com.sena.meciccolombia.mediccolombia.service;

import java.time.*;
import java.util.*;
import java.util.regex.*;
import static com.sena.meciccolombia.mediccolombia.service.AzoeQueryContract.*;
import static com.sena.meciccolombia.mediccolombia.service.AzoeLenguaje.tiene;

/** Bounded natural-language adapter for restoration reads. No writes or implicit identifiers. */
final class AzoeAdvancedRestoration {
    private AzoeAdvancedRestoration() {}
    private static final List<String> MONTHS=List.of("enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre");
    private static final String MONTH=String.join("|",MONTHS);
    private static final String DATE="(?:[0-9]{4}-[0-9]{2}-[0-9]{2}|[0-9]{1,2}/[0-9]{1,2}/[0-9]{4}|[0-9]{1,2} de (?:"+MONTH+") de [0-9]{4})";
    // Resolve all relative endpoints against the same server date, never against a guessed year.
    private static final String ENDPOINT="(?:el )?(?:"+DATE+"|dia de hoy|hoy|ayer|anteayer|manana)";
    private static final Pattern RANGE=Pattern.compile("\\b(?:entre ("+ENDPOINT+") (?:y|hasta) ("+ENDPOINT+")|desde ("+ENDPOINT+") (?:hasta|a) ("+ENDPOINT+")|del? ("+ENDPOINT+") (?:al?|hasta) ("+ENDPOINT+"))\\b");
    private static final Pattern SHORT_RANGE=Pattern.compile("\\b(?:del? (?:el )?([0-9]{1,2}) (?:al?|hasta) (?:el )?([0-9]{1,2})|entre (?:el )?([0-9]{1,2}) (?:y|hasta) (?:el )?([0-9]{1,2})|desde (?:el )?([0-9]{1,2}) hasta (?:el )?([0-9]{1,2})) de ("+MONTH+") de ([0-9]{4})\\b");
    // Detect incomplete "de ... a ..." ranges too; never fall back to just one endpoint.
    private static final Pattern DE_RANGE=Pattern.compile("\\bdel? (?:"+ENDPOINT+"|(?:el )?[0-9]{1,2}) (?:al?|hasta)\\b");
    private static final Pattern LAST_DAYS=Pattern.compile("\\b(?:los )?ultimos ([0-9]{1,4}) dias\\b");
    private static final Pattern NAMED_MONTH=Pattern.compile("\\b(?:el mes de )?("+MONTH+") (?:de )?([0-9]{4})\\b");
    private static final Pattern NAMED_YEAR=Pattern.compile("\\b(?:el )?ano ([0-9]{4})\\b");
    private static final Pattern RELATIVE=Pattern.compile("\\b(?:hoy|ayer|anteayer|manana|esta semana|semana pasada|semana anterior|este mes|mes pasado|mes anterior|este ano|ano pasado|ano anterior)\\b");
    private static final Pattern SINGLE=Pattern.compile("\\b("+DATE+")\\b");
    private static final Pattern GROUP=Pattern.compile("\\b(?:agrupad[oa]s?|desglosad[oa]s?|separad[oa]s?)?\\s*por (estado(?: actual)?|dia|semana|mes)\\b");
    private static final Pattern PREFIX=Pattern.compile("^(?:(?:cuantas|cantidad de|total de|numero de|cuenta(?:me)?|cuentame cuantas|lista(?: de)?|listar|listado de|muestrame(?: la lista de)?|mostrar|dame (?:la lista de|el total de)|compara(?:r)?|comparame|agrupa|desglosa|dime cuantas) )?(?:(las|mis|todas las) )?restauraciones(?:\\s+|$)");
    private static final Pattern COMPARE=Pattern.compile("^(.*)\\s+(?:frente (?:a|al)|contra|con|versus|vs\\.?)\\s+(.+)$");
    private static final Pattern CLIENT=Pattern.compile("^(.*?)(?:^|\\s)(?:del cliente llamado|de la cliente llamada|del cliente|de la cliente) (.+)$");
    private static final Pattern EXACT_REF=Pattern.compile("[0-9]{10,13}");
    private static final String MUTATION="(?:cambia\\w*|pasa\\w*|modifica\\w*|actualiza\\w*|anota\\w*|agrega\\w*|registra\\w*|guarda\\w*|elimina\\w*|borra\\w*|gestiona\\w*|asigna\\w*|pon\\w*|mueve\\w*)";
    private static final String SET_WORDS="(?:estas|esas|aquellas|las anteriores|los anteriores|las listadas|los listados|las seleccionadas|los seleccionados|la seleccion|el conjunto|la lista|las de (?:la )?pagina|los resultados|las restauraciones (?:de la lista|listadas|seleccionadas)|todas las anteriores|todos los anteriores|todas las de (?:la )?lista|todos los de (?:la )?lista)";
    private static final Pattern SET_REF=Pattern.compile("\\b"+SET_WORDS+"\\b");
    private static final Pattern REFINEMENT=Pattern.compile("^(?:(?:y|ahora|entonces) )?(?:exclu(?:ye|ir)|excepto|salvo|quita|retira|sin|solo|solamente|inclu(?:ye|ir)|deja solo)\\b(.*)$");

    enum Action { PAGE, ALL, SHOW, NEXT, PREVIOUS, COUNT, EXCLUDE, ONLY, COUNT_STATE, CLARIFY }
    record SelectionCommand(Action action, Set<String> spvs, String state) {}
    record Request(AzoeQueryContract.Period period, AzoeQueryContract.Period baseline, ComparisonMode comparison,
                   Group group, boolean list, Boolean own, String state, String client, boolean followup) {}
    record Parsed(Request request,String error) {}
    record Time(AzoeQueryContract.Period period,int start,int end) {}

    static String fold(String value) {
        return AzoeIntent.fold(value).replaceFirst("^[¿¡]+","").replaceFirst("[?!.]+$","")
                .replaceFirst("^(?:por favor|azoe)[:, ]+","").replaceFirst("[, ]+por favor$","").strip();
    }
    private static boolean explicitRead(String n) {
        return PREFIX.matcher(n).find() && !n.matches("^"+MUTATION+"\\b.*");
    }
    static boolean candidate(String question, boolean prior) {
        String n=fold(question);
        boolean feature=tiene(n.replace("desde siempre",""),"entre|desde|hasta|del? [0-9]+|ultimos [0-9]+ dias|por estado|por dia|por semana|por mes|compara\\w*|versus|frente a|frente al|contra|vs");
        feature=feature||RANGE.matcher(n).find()||DE_RANGE.matcher(n).find();
        boolean follow=prior&&n.matches("^(?:y|ahora|entonces|solo|tambien)\\b.*")&&feature;
        return explicitRead(n)&&feature||follow;
    }

    /** Set-target mutations must not fall into the legacy batch parser as a list of exclusions. */
    static boolean mutationOnSet(String question, boolean selectionContext) {
        String n=fold(question).replaceFirst("^(?:(?:y|ahora|entonces|luego|por favor) )+","");
        if(!n.matches("^"+MUTATION+"\\b.*"))return false;
        // Existing exact-target annotation text is literal; never scan it for set references.
        if(n.matches("^(?:anota(?:r)?|(?:agrega|registra|anade)(?:r)? (?:una |la )?anotacion)\\s+(?:(?:en|a|al|para) )?(?:el )?(?:spv|psv)\\s*[0-9]{4,13}\\b.*"))return false;
        String target=n.split("\\b(?:con (?:la |el )?(?:observacion|comentario)|observacion:)\\b",2)[0];
        if(SET_REF.matcher(target).find())return true;
        String beforeExclusion=target.split("\\b(?:excepto|salvo)\\b",2)[0];
        boolean explicitTarget=Pattern.compile("\\b(?:spv|psv)\\s*[0-9]{4,13}\\b").matcher(beforeExclusion).find();
        boolean plural=tiene(target,"todas|todos|ambas|ambos|al resto|las demas|los demas|las restauraciones de (?:la |esta )?pagina|los registros de (?:la |esta )?pagina|las restauraciones del resultado");
        return !explicitTarget && (plural || selectionContext&&tiene(target,"excepto|salvo"));
    }

    static SelectionCommand selection(String question, boolean established) {
        String n=fold(question);
        n=n.replaceFirst("^(?:y|ahora|entonces) ","");
        if(n.matches("(?:selecciona(?:r)?|elige|usa|toma|considera) (?:solo |solamente )?(?:la )?(?:pagina actual|pagina visible|pagina|los registros visibles|las visibles)"))
            return cmd(Action.PAGE);
        if(n.matches("(?:selecciona(?:r)?|elige|usa|toma|considera) (?:el )?(?:conjunto completo|total completo|todos los resultados|todas las restauraciones del resultado)"))
            return cmd(Action.ALL);
        if(n.matches("(?:ver |muestra(?:me)? |dame )?(?:la )?seleccion(?: actual)?"))return cmd(Action.SHOW);
        if(n.matches("(?:ver )?(?:siguiente pagina|pagina siguiente) (?:de la |de )seleccion"))return cmd(Action.NEXT);
        if(n.matches("(?:ver )?(?:pagina anterior|anterior pagina) (?:de la |de )seleccion"))return cmd(Action.PREVIOUS);
        if(n.matches("(?:cuantas|cuantos|cantidad|total|cuantas quedaron|cuantos quedaron)(?: (?:hay|quedan|quedaron|en total))?(?: (?:en la seleccion|de la seleccion|seleccionad[oa]s?|de esas|de estos|de ellos|de ellas|de las seleccionadas))?")&&
                (established||tiene(n,"seleccion|seleccionad[oa]s?|de esas|de ellos|de ellas|quedaron")))return cmd(Action.COUNT);
        var state=Pattern.compile("^(?:cuantas|cuantos) (?:de esas|de ellas|de las seleccionadas|de la seleccion|seleccionad[oa]s?)(?: (?:estan|hay|quedan))? (?:en (?:estado )?)?(.+)$").matcher(n);
        if(state.matches()&&(n.contains("de esas")||n.contains("seleccion")||n.contains("de ellas")))
            return new SelectionCommand(Action.COUNT_STATE,Set.of(),state.group(1).strip());
        var refine=REFINEMENT.matcher(n);
        if(refine.matches()&&(tiene(n,"spv|psv|seleccion|conjunto|resultado")||established&&n.matches("^(?:exclu(?:ye|ir)|excepto|salvo|quita|retira|sin|solo|solamente|inclu(?:ye|ir)|deja solo) +[0-9].*"))) {
            String refs=refine.group(1).strip().replaceAll("(?<=\\d),(?=\\d)",", ");
            // Only exact SPVs separated by punctuation/conjunction; never extract numbers from prose.
            if(!refs.matches("(?:(?:el |los )?(?:spv|psv) )?[0-9]{10,13}(?:(?:[,;]\\s*|\\s+y\\s+|\\s+)(?:(?:spv|psv) )?[0-9]{10,13})*"))
                return cmd(Action.CLARIFY);
            var ids=new LinkedHashSet<String>();
            var m=EXACT_REF.matcher(refs);while(m.find())if(!ids.add(m.group()))return cmd(Action.CLARIFY);
            boolean exclude=n.matches("^(?:exclu(?:ye|ir)|excepto|salvo|quita|retira|sin)\\b.*");
            return new SelectionCommand(exclude?Action.EXCLUDE:Action.ONLY,Set.copyOf(ids),null);
        }
        if(established&&n.matches("(?:(?:muestra(?:me)?|ver|lista|dame) )?(?:todas|todos|todas las restauraciones|todos los resultados|las demas|los demas)"))
            return cmd(Action.CLARIFY);
        if(n.matches("^(?:cuantas|cuantos|muestra(?:me)?|lista|ver|dime)\\b.*")&&SET_REF.matcher(n.replaceFirst("^muestrame la lista de restauraciones(?=\\s|$)","muestrame las restauraciones")).find())return cmd(Action.CLARIFY);
        return null;
    }
    private static SelectionCommand cmd(Action a){return new SelectionCommand(a,Set.of(),null);}

    static Parsed parse(String question,LocalDate today,AzoeRecuento.Filtro previous) {
        String n=fold(question);
        boolean follow=previous!=null&&n.matches("^(?:y|ahora|entonces|solo|tambien)\\b.*")&&!explicitRead(n);
        boolean list=n.matches("^(?:lista\\w*|muestrame|mostrar|dame la lista)\\b.*");
        boolean comparison=tiene(n,"compara\\w*|frente a|frente al|versus|vs|contra");
        boolean fullMode=tiene(n,"periodos completos|meses completos|semanas completas");
        boolean equalMode=tiene(n,"dias equivalentes|dias terminados|dias completos equivalentes");
        if(fullMode&&equalMode)return error("Elige comparar periodos completos o días equivalentes, no ambos.");
        n=n.replaceAll("\\b(?:por |a |en |con )?(?:periodos completos|meses completos|semanas completas|dias completos equivalentes|dias equivalentes|dias terminados)\\b"," ").replaceAll("\\s+"," ").strip();
        if(tiene(n,"llegaron|llegadas|se entregaron|se devolvieron|cambiaron de estado|fecha de entrega|fecha de llegada|historico de estados|eventos|movimientos|transiciones"))
            return error("Por ahora comparo fecha de creación y estado actual, no eventos históricos.");
        if(tiene(n,"excepto|salvo|excluye|incluye|sin contar"))return error("Primero consulta la lista, elige página o conjunto completo y luego indica los SPV exactos.");
        AzoeQueryContract.Period baseline=null;
        String right=null;
        if(comparison) {
            var cmp=COMPARE.matcher(n);
            if(!cmp.matches())return error("Indica dos periodos: por ejemplo, compara restauraciones este mes con el mes pasado.");
            n=cmp.group(1).strip();right=cmp.group(2).strip().replaceFirst("^(?:el|la) ","");
        }
        Group group=Group.NONE;
        var g=GROUP.matcher(n);
        if(g.find()){
            group=switch(g.group(1)){case "dia"->Group.DAY;case "semana"->Group.WEEK;case "mes"->Group.MONTH;default->Group.CURRENT_STATE;};
            n=remove(n,g.start(),g.end());
            if(GROUP.matcher(n).find())return error("Elige una sola agrupación: estado, día, semana o mes.");
        }
        if((comparison&&group!=Group.NONE)||(list&&group!=Group.NONE))return error("Elige lista, agrupación o comparación por separado.");
        var prefix=PREFIX.matcher(n);
        Boolean own=null;
        if(prefix.find()){
            if("mis".equals(prefix.group(1)))own=true;
            n=n.substring(prefix.end()).strip();
            // Existential/count language, not an ownership or state filter.
            n=n.replaceFirst("^(?:hay|hubo|existen|tenemos|se (?:han )?(?:registraron|registrado|crearon|creado|subieron|subido|cargaron|cargado))(?:\\s+|$)","");
        }else if(follow)n=n.replaceFirst("^(?:y|ahora|entonces|solo|tambien)(?:\\s+|$)","");
        else return error("Indica una consulta de restauraciones.");
        if(!comparison&&tiene(n,"compara\\w*|versus|vs|contra"))return error("Indica el segundo periodo.");
        try{
            Time t=time(n,today);
            AzoeQueryContract.Period period;
            if(t!=null){period=t.period();n=remove(n,t.start(),t.end());}
            else if(follow&&previous.desde()!=null&&previous.hasta()!=null)period=range(Basis.CALENDAR,previous.desde(),previous.hasta());
            else return error("Indica el periodo: hoy, esta semana, noviembre de 2026 o un rango como «desde el 1 de enero de 2026 hasta hoy».");
            if(comparison){
                var previousPeriod=priorPeriod(period,right);
                if(previousPeriod!=null)baseline=previousPeriod;
                else {
                    Time other=time(right,today);
                    if(other==null||!clean(remove(right,other.start(),other.end())).isEmpty())return error("El segundo periodo debe ser una fecha o intervalo, sin filtros diferentes.");
                    baseline=other.period();
                }
                if(period.grain()!=baseline.grain()||period.dates().equals(baseline.dates()))return error("Compara dos periodos diferentes del mismo tipo.");
            }
            n=clean(n);
            // Ownership clauses are intentional and never name-derived.
            var mine=Pattern.compile("\\b(?:he (?:subido|registrado|creado|cargado|realizado|hecho|ingresado|tramitado)|que (?:subi|registre|cree|cargue|hice)|por mi|mis restauraciones|mias|mios)\\b").matcher(n);
            var total=Pattern.compile("\\b(?:de todos los usuarios|de todos|todo el equipo|global|del sistema)\\b").matcher(n);
            boolean personal=mine.find(),global=total.find();
            if((Boolean.TRUE.equals(own)||personal)&&global)return error("Elige tus restauraciones o las del sistema.");
            if(personal){own=true;n=mine.replaceAll(" ");}
            if(global){own=false;n=total.replaceAll(" ");}
            n=n.replaceAll("\\b(?:registradas|creadas|subidas|cargadas)(?: por mi)?\\b"," ").replaceAll("\\s+"," ").strip();
            String client=null,state=null;
            var c=CLIENT.matcher(n);
            if(c.matches()){
                client=c.group(2).strip();n=c.group(1).strip();
                if(!client.matches("[\\p{L}][\\p{L}\\p{M}.' -]{1,79}")||tiene(client,"hoy|ayer|semana|mes|ano|estado|spv|documento|cliente|garantia|tienda|en|por|con|sin"))return error("Escribe el nombre del cliente al final, después de los demás filtros.");
            }
            n=clean(n);
            if(n.matches("(?:en )?(?:todos los estados|cualquier estado|sin filtrar estado)"))state="";
            else if(n.matches("(?:(?:en|solo|de) )?(?:estado(?: actual)? )?[a-z]+(?: [a-z]+){0,3}")&&!n.isBlank()){
                state=n.replaceFirst("^(?:en|solo|de) ","").replaceFirst("^estado(?: actual)? ","");
                if(tiene(state,"entre|desde|hasta|mes|semana|ano|dia|fecha|cliente|tipo|observacion|guias|todas|todos|y|o|no|sin|con"))
                    return error("No pude resolver ese filtro. Indica un estado actual concreto.");
            }else if(!n.isBlank())return error("No pude resolver todos los filtros. Indica un estado, un cliente o un periodo claro.");
            ComparisonMode mode=comparison?(fullMode?ComparisonMode.COMPLETE_PERIODS:equalMode?ComparisonMode.EQUAL_COMPLETED_DAYS:
                    observe(period,today).coverage()==Coverage.COMPLETE&&observe(baseline,today).coverage()==Coverage.COMPLETE?ComparisonMode.COMPLETE_PERIODS:ComparisonMode.EQUAL_COMPLETED_DAYS):null;
            return new Parsed(new Request(period,baseline,mode,group,list,own,state,client,follow),null);
        }catch(DateTimeException|IllegalArgumentException ex){return error("Revisa las fechas: indica ambos límites (una fecha con año u hoy, ayer, anteayer o mañana), en orden y sin superar 371 días.");}
    }
    private static Parsed error(String msg){return new Parsed(null,msg);}
    private static String remove(String n,int start,int end){return (n.substring(0,start)+" "+n.substring(end)).replaceAll("\\s+"," ").strip();}
    private static String clean(String n){
        return n.replaceAll("^[ ,.;]+|[ ,.;]+$","").replaceFirst("^(?:de|del|durante|en|en el|en la|el|la)$","").strip()
                .replaceAll("\\s+"," ").replaceFirst(" (?:de|del|durante|el|la|en)$","").strip().replaceFirst("^(?:de|del|durante|el|la|en)$","");
    }
    private static AzoeQueryContract.Period priorPeriod(AzoeQueryContract.Period p,String right){
        if(!right.matches("(?:anterior|(?:mes|semana|ano) (?:anterior|pasado|pasada))"))return null;
        if(right.startsWith("mes")&&p.grain()!=Grain.MONTH||right.startsWith("semana")&&p.grain()!=Grain.WEEK||right.startsWith("ano")&&p.grain()!=Grain.YEAR)return null;
        return switch(p.grain()){
            case DAY->day(Basis.CALENDAR,p.from().minusDays(1));
            case WEEK->week(Basis.CALENDAR,p.from().minusWeeks(1));
            case MONTH->month(Basis.CALENDAR,YearMonth.from(p.from()).minusMonths(1));
            case YEAR->year(Basis.CALENDAR,p.from().getYear()-1);
            case RANGE->null;
        };
    }
    private static Time time(String n,LocalDate today){return time(n,today,Basis.CALENDAR);}
    /** Shared grammar, separate calendars. */
    static Time time(String n,LocalDate today,Basis basis){
        var m=RANGE.matcher(n);
        if(m.find()){
            int a=m.group(1)!=null?1:m.group(3)!=null?3:5;
            return new Time(range(basis,date(m.group(a),today),date(m.group(a+1),today)),m.start(),m.end());
        }
        m=SHORT_RANGE.matcher(n);
        if(m.find()){
            int a=m.group(1)!=null?1:m.group(3)!=null?3:5;
            int month=MONTHS.indexOf(m.group(7))+1,y=Integer.parseInt(m.group(8));
            return new Time(range(basis,LocalDate.of(y,month,Integer.parseInt(m.group(a))),LocalDate.of(y,month,Integer.parseInt(m.group(a+1)))),m.start(),m.end());
        }
        // A malformed range must never degrade into a read of just its first date.
        if(tiene(n,"entre|desde|hasta")||DE_RANGE.matcher(n).find()||n.matches(".*\\bdel? [0-9].*\\b(?:al?|hasta)\\b.*"))throw new IllegalArgumentException();
        m=LAST_DAYS.matcher(n);
        if(m.find()){
            int days=Integer.parseInt(m.group(1));
            if(days<1||days>MAX_DAYS)throw new IllegalArgumentException();
            return new Time(range(basis,today.minusDays(days-1L),today),m.start(),m.end());
        }
        // Parse a complete date before a named month included in that date.
        m=SINGLE.matcher(n);
        if(m.find())return new Time(day(basis,date(m.group(1),today)),m.start(),m.end());
        m=NAMED_MONTH.matcher(n);
        if(m.find())return new Time(month(basis,YearMonth.of(Integer.parseInt(m.group(2)),MONTHS.indexOf(m.group(1))+1)),m.start(),m.end());
        m=NAMED_YEAR.matcher(n);
        if(m.find())return new Time(year(basis,Integer.parseInt(m.group(1))),m.start(),m.end());
        m=RELATIVE.matcher(n);
        if(m.find()){
            String v=m.group();
            var period=switch(v){
                case "hoy"->day(basis,today);
                case "ayer"->day(basis,today.minusDays(1));
                case "anteayer"->day(basis,today.minusDays(2));
                case "manana"->day(basis,today.plusDays(1));
                case "esta semana"->week(basis,today);
                case "semana pasada","semana anterior"->week(basis,today.minusWeeks(1));
                case "este mes"->month(basis,(basis==Basis.COMMERCIAL?MarcacionCalculos.periodo(today):YearMonth.from(today)));
                case "mes pasado","mes anterior"->month(basis,(basis==Basis.COMMERCIAL?MarcacionCalculos.periodo(today):YearMonth.from(today)).minusMonths(1));
                case "este ano"->year(basis,(basis==Basis.COMMERCIAL?MarcacionCalculos.periodo(today).getYear():today.getYear()));
                default->year(basis,(basis==Basis.COMMERCIAL?MarcacionCalculos.periodo(today).getYear():today.getYear())-1);
            };
            return new Time(period,m.start(),m.end());
        }
        return null;
    }
    private static LocalDate date(String text,LocalDate today){
        text=text.replaceFirst("^el ","");
        switch(text){
            case "hoy","dia de hoy":return today;
            case "ayer":return today.minusDays(1);
            case "anteayer":return today.minusDays(2);
            case "manana":return today.plusDays(1);
            default:break;
        }
        if(text.matches("[0-9]{4}-[0-9]{2}-[0-9]{2}"))return LocalDate.parse(text);
        if(text.contains("/")){
            var p=text.split("/");return LocalDate.of(Integer.parseInt(p[2]),Integer.parseInt(p[1]),Integer.parseInt(p[0]));
        }
        var p=text.split(" de ");return LocalDate.of(Integer.parseInt(p[2]),MONTHS.indexOf(p[1])+1,Integer.parseInt(p[0]));
    }
}
