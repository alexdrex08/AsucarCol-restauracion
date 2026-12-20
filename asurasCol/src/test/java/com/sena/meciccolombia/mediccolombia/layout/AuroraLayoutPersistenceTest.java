package com.sena.meciccolombia.mediccolombia.layout;

import com.sena.meciccolombia.mediccolombia.security.MyUserDetails;
import com.sena.meciccolombia.mediccolombia.web.layout.AuroraLayoutController;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.security.core.Authentication;
import java.nio.charset.StandardCharsets;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static com.sena.meciccolombia.mediccolombia.layout.AuroraLayoutContract.*;

class AuroraLayoutPersistenceTest {
    static final String WIDGET="w-aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
    static final String EMPTY="{\"schemaVersion\":1,\"layouts\":{}}";
    static byte[] bytes(String s){return s.getBytes(StandardCharsets.UTF_8);}
    static String request(long revision,String placements) {
        return "{\"schemaVersion\":1,\"baseRevision\":"+revision+",\"candidate\":{\"schemaVersion\":1,\"surfaceId\":\"home-workspace\",\"baseRevision\":"+revision+",\"viewportClass\":\"desktop\",\"placements\":"+placements+"}}";
    }
    static String placement(String id,String type,int x,int y,int w,int h) {
        return "{\"instanceId\":\""+id+"\",\"sectionType\":\""+type+"\",\"x\":"+x+",\"y\":"+y+",\"w\":"+w+",\"h\":"+h+"}";
    }
    static byte[] save(long revision){
        return bytes(request(revision,"["+placement(WIDGET,"marcaciones-hoy",0,0,1,1)+"]"));
    }
    static byte[] resetBody(long revision,boolean confirm){
        return bytes("{\"schemaVersion\":1,\"baseRevision\":"+revision+",\"confirm\":"+confirm+"}");
    }
    @Test void strictGeometryAndCatalogue() {
        var updated=update(HOME,save(0));assertEquals(1,updated.layout().placements().size());
        for(String p:List.of(
            placement(WIDGET,"unknown",0,0,1,1),
            placement(WIDGET,"marcaciones-hoy",0,0,1,2),
            placement(WIDGET,"marcaciones-hoy",128,0,1,1),
            placement("123456789","marcaciones-hoy",0,0,1,1),
            placement(WIDGET,"marcaciones-hoy",-1,0,1,1)))
            assertThrows(Invalid.class,()->update(HOME,bytes(request(0,"["+p+"]"))));
        String p=placement(WIDGET,"marcaciones-hoy",0,0,1,1);
        assertThrows(Invalid.class,()->update(HOME,bytes(request(0,"["+p+","+p+"]"))));
        String overlap=placement("w-bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","marcaciones-hoy",0,0,1,1);
        assertThrows(Invalid.class,()->update(HOME,bytes(request(0,"["+p+","+overlap+"]"))));
        assertThrows(Invalid.class,()->update("unknown",save(0)));
        assertThrows(Invalid.class,()->update(HOME,bytes(request(0,"[]").replace("\"desktop\"","\"mobile\""))));
    }
    @Test void fittedHomeWritesAndLegacyReadCompatibility() {
        String last=placement(WIDGET,"marcaciones-hoy",7,3,1,1);
        assertEquals(7,update(HOME,bytes(request(0,"["+last+"]"))).layout().placements().get(0).x());
        String outside=placement(WIDGET,"marcaciones-hoy",8,0,1,1);
        assertThrows(Invalid.class,()->update(HOME,bytes(request(0,"["+outside+"]"))));
        assertThrows(Invalid.class,()->update(HOME,bytes(request(0,"["+placement(WIDGET,"marcaciones-hoy",7,0,2,1)+"]"))));
        var legacy=new Layout("desktop",List.of(new Placement(WIDGET,"marcaciones-hoy",12,0,1,1)));
        assertEquals(legacy,stored(encode(Map.of(HOME,legacy))).get(HOME));
    }
    @Test void restorationShortcutsHaveOnlyReviewedShapes() {
        for(String type:List.of("restauraciones-acceso","restauraciones-nueva-acceso")) {
            assertEquals(type,update(HOME,bytes(request(0,"["+placement(WIDGET,type,6,0,2,1)+"]"))).layout().placements().get(0).sectionType());
            assertThrows(Invalid.class,()->update(HOME,bytes(request(0,"["+placement(WIDGET,type,0,0,2,2)+"]"))));
        }
    }
    @Test void restorationMetricShapesAreBoundedAndReviewed() {
        for(String type:List.of("restauraciones-pendientes","restauraciones-alertas","restauraciones-creadas-semana","restauraciones-finalizacion","restauraciones-entregadas-hoy")) {
            var p=update(HOME,bytes(request(0,"["+placement(WIDGET,type,0,0,2,1)+"]"))).layout().placements().get(0);
            assertEquals(type,p.sectionType());
            assertThrows(Invalid.class,()->update(HOME,bytes(request(0,"["+placement(WIDGET,type,0,0,4,1)+"]"))));
        }
        assertThrows(Invalid.class,()->update(HOME,bytes(request(0,"["+placement(WIDGET,"restauraciones-pendientes",0,0,2,2)+"]"))));
    }
    @Test void recentRestorationsFormats() {
        for(int[] shape:new int[][]{{2,1},{2,2},{3,2}}) {
            var p=update(HOME,bytes(request(0,"["+placement(WIDGET,"restauraciones-recientes",0,0,shape[0],shape[1])+"]"))).layout().placements().get(0);
            assertEquals(shape[0],p.w());assertEquals(shape[1],p.h());
        }
        assertThrows(Invalid.class,()->update(HOME,bytes(request(0,"["+placement(WIDGET,"restauraciones-recientes",0,0,4,1)+"]"))));
    }
    @Test void chartsAllowReviewedFormatsAndFavorites(){
        for(String type:List.of("restauraciones-por-estado","restauraciones-por-tipo","restauraciones-tendencia-7d","marcaciones-ventas-semana","marcaciones-comparativa-semanal")){
            for(int[] shape:new int[][]{{2,1},{2,2},{3,2}}){
                var p=update(HOME,bytes(request(0,"["+placement(WIDGET,type,0,0,shape[0],shape[1])+"]"))).layout().placements().get(0);
                assertEquals(shape[0],p.w());assertEquals(shape[1],p.h());
            }
            assertThrows(Invalid.class,()->update(HOME,bytes(request(0,"["+placement(WIDGET,type,0,0,1,1)+"]"))));
        }
        assertEquals(3,update(HOME,favoriteRequest(0,"[\"restauraciones-por-estado\",\"restauraciones-por-tipo\",\"restauraciones-tendencia-7d\"]")).favorites().placements().size());
    }
    @Test void photoBannerAndIntermediateShapes() {
        for(int[] shape:new int[][]{{1,1},{2,1},{3,1},{4,1},{1,2},{2,2}}) {
            var p=update(HOME,bytes(request(0,"["+placement(WIDGET,PHOTO,0,0,shape[0],shape[1])+"]"))).layout().placements().get(0);
            assertEquals(shape[0],p.w());assertEquals(shape[1],p.h());
        }
        for(int[] shape:new int[][]{{5,1},{3,2},{1,3}})
            assertThrows(Invalid.class,()->update(HOME,bytes(request(0,"["+placement(WIDGET,PHOTO,0,0,shape[0],shape[1])+"]"))));
        assertThrows(Invalid.class,()->update(HOME,bytes(request(0,"["+placement(WIDGET,PHOTO,5,0,4,1)+"]"))));
    }
    @Test void operationalSurfacesRequireExactSectionsAndGeometry() {
        String surface="marcaciones-resumen";
        String week=placement("semana","semana",0,0,1,1);
        String month=placement("mes","mes",1,0,1,1);
        String rhythm=placement("ritmo","ritmo",2,0,1,1);
        String valid=request(0,"["+week+","+month+","+rhythm+"]").replace(HOME,surface);
        var layout=update(surface,bytes(valid)).layout();
        assertEquals(3,layout.placements().size());
        assertEquals(layout,stored(encode(Map.of(surface,layout,HOME,update(HOME,save(0)).layout()))).get(surface));
        for(String bad:List.of(
            valid.replace(","+rhythm,""),
            valid.replace(rhythm,week),
            valid.replace(rhythm,placement("other","ritmo",2,0,1,1)),
            valid.replace(rhythm,placement("ritmo","ritmo",1,0,1,1)),
            valid.replace(rhythm,placement("ritmo","ritmo",2,7,1,2)),
            valid.replace(rhythm,placement("ritmo","ritmo",2,0,2,1)),
            valid.replace(rhythm,placement("ritmo","ritmo",2,0,1,3))))
            assertThrows(Invalid.class,()->update(surface,bytes(bad)));
        String[] ids={"restauraciones","marcaciones","clientes","usuarios","parametros"};
        List<String> modules=new ArrayList<>();
        for(int j=0;j<ids.length;j++)modules.add(placement(ids[j],ids[j],j%3,j/3,1,1));
        var inicio=update("inicio-modulos",bytes(request(0,"["+String.join(",",modules)+"]").replace(HOME,"inicio-modulos"))).layout();
        var aggregate=Map.of(surface,layout,"inicio-modulos",inicio,HOME,update(HOME,save(0)).layout());
        assertEquals(aggregate,stored(encode(aggregate)));
        assertEquals(3,snapshot(3,aggregate).layouts().size());
    }
    @Test void rejectsOwnerDataDuplicateKeysAndTrailingJson() {
        String valid=new String(save(0),StandardCharsets.UTF_8);
        for(String s:List.of(valid.replaceFirst("\\{","{\"ownerId\":2,"),
            valid.replaceFirst("\\{","{\"schemaVersion\":1,"),
            valid+" {}",valid.replace("\"x\":0","\"x\":0.5"),valid.replace("\"x\":0","\"x\":\"0\""),
            valid.replace("\"w\":1","\"w\":1,\"value\":42")))
            assertThrows(Invalid.class,()->update(HOME,bytes(s)));
        assertThrows(Invalid.class,()->update(HOME,new byte[MAX_BYTES+1]));
        assertThrows(Invalid.class,()->reset(resetBody(0,false)));
        assertThrows(Invalid.class,()->reset(bytes("{\"schemaVersion\":1,\"baseRevision\":0,\"confirm\":\"true\"}")));
    }
    @Test void roundTripKeepsOnlyGeometryAndRebasesRevision() {
        var data=Map.of(HOME,update(HOME,save(0)).layout());
        var encoded=encode(data);assertFalse(encoded.contains("baseRevision"));assertFalse(encoded.contains("owner"));
        assertEquals(data,stored(encoded));assertEquals(7,snapshot(7,data).layouts().get(HOME).baseRevision());
        assertThrows(Corrupt.class,()->stored("{\"schemaVersion\":2,\"layouts\":{}}"));
        assertThrows(Corrupt.class,()->stored("invalid"));
    }
    private static byte[] favoriteRequest(long revision,String favorites){
        String body=request(revision,"[]");
        return bytes(body.substring(0,body.length()-1)+",\"favorites\":"+favorites+"}");
    }
    @Test void favoritePresetsAreStrictAndIndependentOfGeometry(){
        var u=update(HOME,favoriteRequest(0,"[\"marcaciones-acceso\",\"restauraciones-entregadas-semana\"]"));
        assertTrue(u.layout().placements().isEmpty());assertEquals(2,u.favorites().placements().size());
        assertEquals("marcaciones-acceso",u.favorites().placements().get(0).sectionType());
        assertEquals(Map.of(HOME,u.layout(),FAVORITES,u.favorites()),stored(encode(Map.of(HOME,u.layout(),FAVORITES,u.favorites()))));
        for(String invalid:List.of("[\"https://evil.test\"]","[\"personal-imagen\"]","[\"marcaciones-acceso\",\"marcaciones-acceso\"]","[{}]","null"))
            assertThrows(Invalid.class,()->update(HOME,favoriteRequest(0,invalid)));
        assertThrows(Invalid.class,()->update(FAVORITES,favoriteRequest(0,"[]")));
        assertNull(update(HOME,save(0)).favorites());
        for(String type:List.of("marcaciones-acceso","clientes-acceso","restauraciones-entregadas-semana"))
            assertEquals(type,update(HOME,bytes(request(0,"["+placement(WIDGET,type,0,0,2,1)+"]"))).layout().placements().get(0).sectionType());
    }
    private static byte[] shortcutRequest(long revision,String target){
        String body=request(revision,"["+placement(WIDGET,CUSTOM,0,0,1,1)+"]");
        return bytes(body.substring(0,body.length()-1)+",\"shortcuts\":[{\"instanceId\":\""+WIDGET+"\",\"target\":\""+target+"\"}]}");
    }
    @Test void customShortcutsAreStrictAndRoundTrip(){
        var u=update(HOME,shortcutRequest(0,"record:restauracion-detalle:42:2790"));
        assertEquals("record:restauracion-detalle:42:2790",u.shortcuts().placements().get(0).sectionType());
        var saved=Map.of(HOME,u.layout(),SHORTCUTS,u.shortcuts());
        assertEquals(saved,stored(encode(saved)));
        for(String target:List.of("nav:reporte-general","record:cliente-detalle:42"))assertNotNull(update(HOME,shortcutRequest(0,target)).shortcuts());
        for(String target:List.of("https://evil.test","nav:logout","nav:home-workspace","record:restauracion-detalle:42:123456","record:cliente-detalle:9223372036854775808","record:cliente-detalle:42:1234","record:cliente-detalle:42/1"))
            assertThrows(Invalid.class,()->update(HOME,shortcutRequest(0,target)));
        assertThrows(Invalid.class,()->update(HOME,bytes(request(0,"["+placement(WIDGET,CUSTOM,0,0,1,1)+"]"))));
        assertThrows(Corrupt.class,()->encode(Map.of(HOME,u.layout())));
        assertThrows(Invalid.class,()->update(SHORTCUTS,shortcutRequest(0,"nav:perfil")));
    }
    @Test void isolatedAccountsResetAndConflicts() {
        AuroraLayoutStore store=mock(AuroraLayoutStore.class);
        Map<Long,AuroraLayoutStore.Row> rows=new HashMap<>();
        when(store.find(anyLong(),anyBoolean())).thenAnswer(i->Optional.ofNullable(rows.get(i.getArgument(0))));
        doAnswer(i->{rows.putIfAbsent(i.getArgument(0),new AuroraLayoutStore.Row(0,i.getArgument(1)));return null;}).when(store).ensure(anyLong(),anyString());
        when(store.replace(anyLong(),anyLong(),anyString())).thenAnswer(i->{
            long owner=i.getArgument(0),rev=i.getArgument(1);var current=rows.get(owner);
            if(current.revision()!=rev)return false;rows.put(owner,new AuroraLayoutStore.Row(rev+1,i.getArgument(2)));return true;
        });
        var service=new AuroraLayoutService(store);
        assertEquals(0,service.read(1).revision());assertTrue(rows.isEmpty());
        assertEquals(1,service.save(1,HOME,favoriteRequest(0,"[\"marcaciones-hoy\"]")).revision());
        assertEquals("marcaciones-hoy",service.read(1).layouts().get(FAVORITES).placements().get(0).sectionType());
        assertTrue(service.read(2).layouts().isEmpty());
        assertEquals(1,service.save(2,HOME,save(0)).revision());
        assertThrows(Conflict.class,()->service.save(1,HOME,save(0)));
        var reset=service.resetAll(1,resetBody(1,true));assertEquals(2,reset.revision());assertTrue(reset.layouts().isEmpty());
        assertEquals(1,service.read(2).layouts().size());
        assertThrows(Conflict.class,()->service.save(1,HOME,save(1)));
        assertThrows(Invalid.class,()->service.resetAll(2,resetBody(1,false)));
        assertEquals(1,service.read(2).revision());
        assertEquals(3,service.resetAll(1,resetBody(2,true)).revision());
        assertEquals(1,service.read(2).revision());
        assertEquals(4,service.save(1,HOME,shortcutRequest(3,"nav:perfil")).revision());
        assertFalse(service.read(2).layouts().containsKey(SHORTCUTS));
        assertEquals("nav:perfil",service.read(1).layouts().get(SHORTCUTS).placements().get(0).sectionType());
        assertEquals(5,service.save(1,HOME,shortcutRequest(4,"record:cliente-detalle:42")).revision());
        assertEquals(WIDGET,service.read(1).layouts().get(HOME).placements().get(0).instanceId());
        assertFalse(service.save(1,HOME,save(5)).layouts().containsKey(SHORTCUTS));

    }
    @Test void corruptStoredDataCannotBeOverwritten() {
        var store=mock(AuroraLayoutStore.class);
        when(store.find(1,true)).thenReturn(Optional.of(new AuroraLayoutStore.Row(2,"corrupt")));
        var service=new AuroraLayoutService(store);
        assertThrows(Corrupt.class,()->service.save(1,HOME,save(2)));
        assertThrows(Corrupt.class,()->service.resetAll(1,resetBody(2,true)));
        verify(store,never()).replace(anyLong(),anyLong(),anyString());
    }
    private static Authentication actor(long id){
        var auth=mock(Authentication.class);var user=mock(MyUserDetails.class);
        when(auth.isAuthenticated()).thenReturn(true);when(auth.getPrincipal()).thenReturn(user);when(user.isEnabled()).thenReturn(true);
        when(user.getId()).thenReturn(id);when(user.getRol()).thenReturn("ADMIN");return auth;
    }
    @Test void controllerAuthorizationAndScope() {
        var service=mock(AuroraLayoutService.class);var api=new AuroraLayoutController(service);
        var req=new MockHttpServletRequest();var auth=actor(8);
        assertEquals(403,api.read(null,req,"s").getStatusCode().value());
        assertEquals(403,api.read(auth,req,"s").getStatusCode().value());
        var session=req.getSession();session.setAttribute("aurora.continuity.scope","s");
        session.setAttribute("aurora.continuity.scope.owner","9:ADMIN");
        assertEquals(403,api.read(auth,req,"s").getStatusCode().value());
        session.setAttribute("aurora.continuity.scope.owner","8:ADMIN");
        assertEquals(403,api.read(auth,req,"old").getStatusCode().value());
        req.setQueryString("ownerId=9");assertEquals(400,api.read(auth,req,"s").getStatusCode().value());
        req.setQueryString(null);verifyNoInteractions(service);
        when(service.read(8)).thenReturn(snapshot(0,Map.of()));
        assertEquals(200,api.read(auth,req,"s").getStatusCode().value());
        assertEquals("no-store",api.read(auth,req,"s").getHeaders().getCacheControl());
        verify(service,times(2)).read(8);
    }
    @Test void controllerReportsConflictAndBoundsWithoutExposingData() {
        var service=mock(AuroraLayoutService.class);var api=new AuroraLayoutController(service);
        var req=new MockHttpServletRequest();var auth=actor(8);var session=req.getSession();
        session.setAttribute("aurora.continuity.scope","s");session.setAttribute("aurora.continuity.scope.owner","8:ADMIN");
        req.setContent(new byte[MAX_BYTES+1]);assertEquals(413,api.save(HOME,auth,req,"s").getStatusCode().value());
        verifyNoInteractions(service);
        req.setContent(save(0));when(service.save(eq(8L),eq(HOME),any(byte[].class))).thenThrow(new Conflict());
        var result=api.save(HOME,auth,req,"s");assertEquals(409,result.getStatusCode().value());assertNull(result.getBody());
        when(service.read(8)).thenAnswer(i->{session.setAttribute("aurora.continuity.scope","new");return snapshot(0,Map.of());});
        assertEquals(403,api.read(auth,req,"s").getStatusCode().value());
    }
}
