package com.sena.meciccolombia.mediccolombia.layout;

import com.fasterxml.jackson.core.*;
import com.fasterxml.jackson.databind.*;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.*;

/** Storage/wire contract, independent of DOM, business records and owner IDs. */
public final class AuroraLayoutContract {
    public static final int MAX_BYTES=65536, MAX_PLACEMENTS=256, MAX_GRID=128;
    public static final long MAX_REVISION=9007199254740991L;
    public static final String HOME="home-workspace", PHOTO="personal-imagen", FAVORITES="home-favorites", SHORTCUTS="home-shortcuts", CUSTOM="personal-acceso";
    public static boolean photoId(String id){return id!=null&&id.matches("w-[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}");}
    public static final int HOME_COLUMNS=8, HOME_ROWS=4;
    private static final ObjectMapper JSON=new ObjectMapper(JsonFactory.builder()
        .enable(StreamReadFeature.STRICT_DUPLICATE_DETECTION)
        .streamReadConstraints(StreamReadConstraints.builder().maxNestingDepth(12).maxStringLength(256).maxNumberLength(20).build())
        .build()).enable(DeserializationFeature.FAIL_ON_TRAILING_TOKENS);
    private AuroraLayoutContract() {}
    public record Placement(String instanceId,String sectionType,int x,int y,int w,int h) {}
    public record Layout(String viewportClass,List<Placement> placements) {}
    public record Candidate(int schemaVersion,String surfaceId,long baseRevision,String viewportClass,List<Placement> placements) {}
    public record Snapshot(int schemaVersion,long revision,Map<String,Candidate> layouts) {}
    public record Update(long baseRevision,Layout layout,Layout favorites,Layout shortcuts) {}
    public record Stored(int schemaVersion,Map<String,Layout> layouts) {}
    public static final class Invalid extends RuntimeException {}
    public static final class Corrupt extends RuntimeException {}
    public static final class Conflict extends RuntimeException {}
    private static Invalid invalid(){return new Invalid();}
    private static JsonNode parse(byte[] raw) {
        if(raw==null||raw.length==0||raw.length>MAX_BYTES)throw invalid();
        try { return JSON.readTree(raw); } catch(IOException e){throw invalid();}
    }
    private static void exact(JsonNode n,String... fields) {
        if(n==null||!n.isObject()||n.size()!=fields.length)throw invalid();
        for(String field:fields)if(!n.has(field))throw invalid();
    }
    private static String text(JsonNode n) {
        if(n==null||!n.isTextual())throw invalid();
        return n.textValue();
    }
    private static long number(JsonNode n,long min,long max) {
        if(n==null||!n.isIntegralNumber()||!n.canConvertToLong())throw invalid();
        long v=n.longValue();if(v<min||v>max)throw invalid();return v;
    }
    private static void version(JsonNode n){number(n,1,1);}
    private static boolean shape(String type,int w,int h) {
        return switch(type) {
            case PHOTO -> (w>=1&&w<=4&&h==1)||(w>=1&&w<=2&&h==2);
            case CUSTOM, "marcaciones-hoy", "restauraciones-acceso", "restauraciones-nueva-acceso", "restauraciones-pendientes", "restauraciones-alertas", "restauraciones-entregadas-hoy", "marcaciones-acceso", "clientes-acceso" -> (w==1||w==2)&&h==1;
            case "marcaciones-presupuesto-semanal", "restauraciones-creadas-semana", "restauraciones-entregadas-semana", "marcaciones-meta-pendiente" -> w==2&&(h==1||h==2);
            case "marcaciones-cumplimiento-semanal", "restauraciones-finalizacion", "restauraciones-recientes", "restauraciones-por-estado", "restauraciones-por-tipo", "restauraciones-tendencia-7d", "marcaciones-ventas-semana", "marcaciones-comparativa-semanal" -> (w==2&&(h==1||h==2))||(w==3&&h==2);
            default -> false;
        };
    }
    private static final Map<String,Set<String>> OPERATIONS=Map.of(
        "inicio-modulos",Set.of("restauraciones","marcaciones","clientes","usuarios","parametros"),
        "marcaciones-resumen",Set.of("semana","mes","ritmo"));
    private static boolean favoriteType(String type){return !PHOTO.equals(type)&&!CUSTOM.equals(type)&&shape(type,2,1);}
    private static Layout favoriteList(JsonNode list) {
        if(list==null||!list.isArray()||list.size()>32)throw invalid();
        List<Placement> items=new ArrayList<>();Set<String> seen=new HashSet<>();
        for(JsonNode item:list){String type=text(item);if(!favoriteType(type)||!seen.add(type))throw invalid();
            items.add(new Placement(type,type,items.size(),0,1,1));}
        return new Layout("desktop",List.copyOf(items));
    }
    private static final Set<String> SHORTCUT_DESTINATIONS=Set.of("inicio","restauraciones","nueva-restauracion","clientes","marcaciones","reportes","reporte-general","exportaciones","perfil","config-perfil","config-general","aurora","usuarios","nuevo-usuario","nosotros");
    private static boolean target(String type){
        if(type.startsWith("nav:"))return SHORTCUT_DESTINATIONS.contains(type.substring(4));
        if(!type.matches("record:(restauracion-detalle:[1-9][0-9]{0,18}:[0-9]{4}|cliente-detalle:[1-9][0-9]{0,18})"))return false;
        try{return Long.parseLong(type.split(":")[2])>0;}catch(NumberFormatException e){return false;}
    }
    private static Layout shortcutList(JsonNode list,boolean stored){
        if(list==null||!list.isArray()||list.size()>32)throw invalid();
        List<Placement> items=new ArrayList<>();Set<String> seen=new HashSet<>();
        for(JsonNode item:list){
            if(stored)exact(item,"instanceId","sectionType","x","y","w","h");else exact(item,"instanceId","target");
            String id=text(item.get("instanceId")),type=text(item.get(stored?"sectionType":"target"));
            if(!photoId(id)||!seen.add(id)||!target(type))throw invalid();
            if(stored&&(number(item.get("x"),0,31)!=items.size()||number(item.get("y"),0,0)!=0||number(item.get("w"),1,1)!=1||number(item.get("h"),1,1)!=1))throw invalid();
            items.add(new Placement(id,type,items.size(),0,1,1));
        }
        return new Layout("desktop",List.copyOf(items));
    }
    public static void validateShortcuts(Map<String,Layout> layouts){
        Layout home=layouts.get(HOME),shortcuts=layouts.get(SHORTCUTS);
        Set<String> ids=new HashSet<>(),targets=new HashSet<>();
        if(home!=null)for(Placement p:home.placements())if(CUSTOM.equals(p.sectionType()))ids.add(p.instanceId());
        if(shortcuts!=null)for(Placement p:shortcuts.placements())targets.add(p.instanceId());
        if(!ids.equals(targets))throw invalid();
    }
    private static Layout layout(String surface,JsonNode viewport,JsonNode list) {
        if(SHORTCUTS.equals(surface)){if(!"desktop".equals(text(viewport)))throw invalid();return shortcutList(list,true);}
        if(FAVORITES.equals(surface)){
            if(!"desktop".equals(text(viewport))||list==null||!list.isArray()||list.size()>32)throw invalid();
            var types=JSON.createArrayNode();int index=0;
            for(JsonNode p:list){exact(p,"instanceId","sectionType","x","y","w","h");
                String type=text(p.get("sectionType"));
                if(!type.equals(text(p.get("instanceId")))||number(p.get("x"),0,31)!=index++||number(p.get("y"),0,0)!=0||number(p.get("w"),1,1)!=1||number(p.get("h"),1,1)!=1)throw invalid();
                types.add(type);}
            return favoriteList(types);
        }
        boolean home=HOME.equals(surface);
        Set<String> required=OPERATIONS.get(surface);
        if((!home&&required==null)||!"desktop".equals(text(viewport))||list==null||!list.isArray()||list.size()>MAX_PLACEMENTS)throw invalid();
        Set<String> ids=new HashSet<>();List<Placement> result=new ArrayList<>();
        boolean[][] occupied=new boolean[MAX_GRID][MAX_GRID];
        for(JsonNode p:list) {
            exact(p,"instanceId","sectionType","x","y","w","h");
            String id=text(p.get("instanceId")),type=text(p.get("sectionType"));
            if(home&&!photoId(id)||!home&&(!id.equals(type)||!required.contains(type))||!ids.add(id))throw invalid();
            int x=(int)number(p.get("x"),0,MAX_GRID-1),y=(int)number(p.get("y"),0,MAX_GRID-1);
            int w=(int)number(p.get("w"),1,MAX_GRID),h=(int)number(p.get("h"),1,MAX_GRID);
            if(home?(!shape(type,w,h)||x+w>MAX_GRID||y+h>MAX_GRID):(w>3||h>2||x+w>3||y+h>8))throw invalid();
            for(int row=y;row<y+h;row++)for(int col=x;col<x+w;col++){
                if(occupied[row][col])throw invalid();occupied[row][col]=true;
            }
            result.add(new Placement(id,type,x,y,w,h));
        }
        if(!home&&!ids.equals(required))throw invalid();
        return new Layout("desktop",List.copyOf(result));
    }
    public static Update update(String surface,byte[] raw) {
        JsonNode n=parse(raw);
        if(FAVORITES.equals(surface)||SHORTCUTS.equals(surface))throw invalid();
        boolean withFavorites=HOME.equals(surface)&&n!=null&&n.has("favorites");
        boolean withShortcuts=HOME.equals(surface)&&n!=null&&n.has("shortcuts");
        List<String> keys=new ArrayList<>(List.of("schemaVersion","baseRevision","candidate"));
        if(withFavorites)keys.add("favorites");if(withShortcuts)keys.add("shortcuts");exact(n,keys.toArray(String[]::new));
        version(n.get("schemaVersion"));
        long revision=number(n.get("baseRevision"),0,MAX_REVISION);JsonNode c=n.get("candidate");
        exact(c,"schemaVersion","surfaceId","baseRevision","viewportClass","placements");version(c.get("schemaVersion"));
        if(!surface.equals(text(c.get("surfaceId")))||revision!=number(c.get("baseRevision"),0,MAX_REVISION))throw invalid();
        Layout candidate=layout(surface,c.get("viewportClass"),c.get("placements"));
        // Historical P1 layouts remain readable; new Home writes use the fitted P3 board.
        if(HOME.equals(surface)&&candidate.placements().stream().anyMatch(p->p.x()+p.w()>HOME_COLUMNS||p.y()+p.h()>HOME_ROWS))throw invalid();
        Layout shortcuts=withShortcuts?shortcutList(n.get("shortcuts"),false):null;
        if(HOME.equals(surface))validateShortcuts(shortcuts==null?Map.of(HOME,candidate):Map.of(HOME,candidate,SHORTCUTS,shortcuts));
        return new Update(revision,candidate,withFavorites?favoriteList(n.get("favorites")):null,shortcuts);
    }
    public static long reset(byte[] raw) {
        JsonNode n=parse(raw);exact(n,"schemaVersion","baseRevision","confirm");version(n.get("schemaVersion"));
        if(!n.get("confirm").isBoolean()||!n.get("confirm").booleanValue())throw invalid();
        return number(n.get("baseRevision"),0,MAX_REVISION);
    }
    public static Map<String,Layout> stored(String payload) {
        try {
            if(payload==null||payload.length()>MAX_BYTES)throw invalid();
            JsonNode n=parse(payload.getBytes(StandardCharsets.UTF_8));exact(n,"schemaVersion","layouts");version(n.get("schemaVersion"));
            JsonNode layouts=n.get("layouts");if(!layouts.isObject()||layouts.size()>OPERATIONS.size()+3)throw invalid();
            Map<String,Layout> result=new LinkedHashMap<>();
            var fields=layouts.fields();while(fields.hasNext()){
                var field=fields.next();JsonNode value=field.getValue();exact(value,"viewportClass","placements");
                result.put(field.getKey(),layout(field.getKey(),value.get("viewportClass"),value.get("placements")));
            }
            validateShortcuts(result);return Collections.unmodifiableMap(result);
        }catch(Invalid e){throw new Corrupt();}
    }
    public static String encode(Map<String,Layout> layouts) {
        try {
            String payload=JSON.writeValueAsString(new Stored(1,layouts));
            stored(payload);return payload;
        }catch(JsonProcessingException e){throw new Corrupt();}
    }
    public static Snapshot snapshot(long revision,Map<String,Layout> layouts) {
        if(revision<0||revision>MAX_REVISION)throw new Corrupt();
        Map<String,Candidate> result=new LinkedHashMap<>();
        layouts.forEach((surface,layout)->result.put(surface,new Candidate(1,surface,revision,layout.viewportClass(),layout.placements())));
        return new Snapshot(1,revision,Collections.unmodifiableMap(result));
    }
}
