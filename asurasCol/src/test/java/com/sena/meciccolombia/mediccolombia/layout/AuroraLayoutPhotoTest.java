package com.sena.meciccolombia.mediccolombia.layout;

import com.sena.meciccolombia.mediccolombia.security.MyUserDetails;
import com.sena.meciccolombia.mediccolombia.web.layout.AuroraLayoutController;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockPart;
import org.springframework.security.core.Authentication;
import java.awt.image.BufferedImage;
import java.io.*;
import java.util.*;
import javax.imageio.ImageIO;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static com.sena.meciccolombia.mediccolombia.layout.AuroraLayoutContract.*;
import static com.sena.meciccolombia.mediccolombia.layout.AuroraLayoutPersistenceTest.*;

class AuroraLayoutPhotoTest {
    static byte[] png(int w,int h) throws IOException {
        var image=new BufferedImage(w,h,BufferedImage.TYPE_INT_ARGB);
        var out=new ByteArrayOutputStream();ImageIO.write(image,"png",out);image.flush();return out.toByteArray();
    }
    static byte[] photoRequest(long revision){return bytes(request(revision,"["+placement(WIDGET,PHOTO,0,0,2,2)+"]"));}
    @Test void codecNormalizesAndRejectsInvalidImages() throws Exception {
        byte[] normalized=AuroraPhotoCodec.normalize(png(1600,900));
        assertEquals(255,normalized[0]&255);assertEquals(216,normalized[1]&255);
        var decoded=ImageIO.read(new ByteArrayInputStream(normalized));
        assertEquals(1024,decoded.getWidth());assertEquals(576,decoded.getHeight());assertFalse(decoded.getColorModel().hasAlpha());
        assertThrows(Invalid.class,()->AuroraPhotoCodec.normalize(bytes("<svg onload='alert(1)'/>")));
        assertThrows(Invalid.class,()->AuroraPhotoCodec.normalize(new byte[AuroraPhotoCodec.MAX_INPUT+1]));
        assertThrows(Invalid.class,()->AuroraPhotoCodec.normalize(png(4097,1)));
        assertThrows(Invalid.class,()->AuroraPhotoCodec.normalize(new byte[]{(byte)137,80,78,71,13,10,26,10}));
    }
    @Test void requiresPhotoForNewInstanceAndRejectsUnrelatedFiles() throws Exception {
        var store=mock(AuroraLayoutStore.class);var service=new AuroraLayoutService(store);
        when(store.find(1,true)).thenReturn(Optional.of(new AuroraLayoutStore.Row(0,EMPTY)));
        assertThrows(Invalid.class,()->service.save(1,HOME,photoRequest(0)));
        verify(store,never()).replace(anyLong(),anyLong(),anyString());
        byte[] png=png(20,20);
        assertThrows(Invalid.class,()->service.saveWithPhotos(1,save(0),Map.of(WIDGET,png)));
        assertThrows(Invalid.class,()->service.saveWithPhotos(1,photoRequest(0),Map.of("other",png)));
        when(store.replace(eq(1L),eq(0L),anyString())).thenReturn(true);
        var snapshot=service.saveWithPhotos(1,photoRequest(0),Map.of(WIDGET,png));
        assertEquals(1,snapshot.revision());assertEquals(PHOTO,snapshot.layouts().get(HOME).placements().get(0).sectionType());
        verify(store).putPhoto(eq(1L),eq(WIDGET),any(byte[].class));
    }
    @Test void readAndResetAreScopedToLayoutOwner() throws Exception {
        var store=mock(AuroraLayoutStore.class);var service=new AuroraLayoutService(store);
        var payload=encode(Map.of(HOME,update(HOME,photoRequest(0)).layout()));
        when(store.find(1,false)).thenReturn(Optional.of(new AuroraLayoutStore.Row(1,payload)));
        when(store.find(2,false)).thenReturn(Optional.of(new AuroraLayoutStore.Row(0,EMPTY)));
        byte[] jpeg=AuroraPhotoCodec.normalize(png(20,20));
        when(store.photo(1,WIDGET)).thenReturn(Optional.of(jpeg));
        assertArrayEquals(jpeg,service.readPhoto(1,WIDGET).orElseThrow());
        assertTrue(service.readPhoto(2,WIDGET).isEmpty());verify(store,never()).photo(2,WIDGET);
        when(store.find(1,true)).thenReturn(Optional.of(new AuroraLayoutStore.Row(1,payload)));
        when(store.replace(eq(1L),eq(1L),anyString())).thenReturn(true);
        service.resetAll(1,resetBody(1,true));verify(store).deletePhoto(1,WIDGET);
        verify(store,never()).deletePhoto(2,WIDGET);
    }
    @Test void multipartAndReadRequireAuthenticatedScope() throws Exception {
        var service=mock(AuroraLayoutService.class);var api=new AuroraLayoutController(service);
        var auth=mock(Authentication.class);var user=mock(MyUserDetails.class);
        when(auth.isAuthenticated()).thenReturn(true);when(auth.getPrincipal()).thenReturn(user);
        when(user.isEnabled()).thenReturn(true);when(user.getId()).thenReturn(8L);when(user.getRol()).thenReturn("ADMIN");
        var req=new MockHttpServletRequest();var session=req.getSession();session.setAttribute("aurora.continuity.scope","s");session.setAttribute("aurora.continuity.scope.owner","8:ADMIN");
        req.addPart(new MockPart("layout",photoRequest(0)));req.addPart(new MockPart(WIDGET,"photo.png",png(10,10)));
        assertEquals(403,api.savePhotos(auth,req,"other").getStatusCode().value());verifyNoInteractions(service);
        when(service.saveWithPhotos(eq(8L),any(byte[].class),anyMap())).thenReturn(snapshot(1,Map.of()));
        assertEquals(200,api.savePhotos(auth,req,"s").getStatusCode().value());
        req.addPart(new MockPart(WIDGET,"duplicate.png",png(10,10)));
        assertEquals(400,api.savePhotos(auth,req,"s").getStatusCode().value());
        byte[] jpeg=AuroraPhotoCodec.normalize(png(10,10));
        when(service.readPhoto(8,WIDGET)).thenReturn(Optional.of(jpeg));
        var result=api.photo(WIDGET,auth,req,"s");
        assertEquals(200,result.getStatusCode().value());assertEquals("image/jpeg",result.getHeaders().getContentType().toString());
        assertEquals("no-store",result.getHeaders().getCacheControl());assertArrayEquals(jpeg,(byte[])result.getBody());
        assertEquals(403,api.photo(WIDGET,auth,req,"bad").getStatusCode().value());
        when(service.readPhoto(8,WIDGET)).thenReturn(Optional.empty());assertEquals(404,api.photo(WIDGET,auth,req,"s").getStatusCode().value());
    }
}
