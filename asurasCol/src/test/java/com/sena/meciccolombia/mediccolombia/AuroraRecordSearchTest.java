package com.sena.meciccolombia.mediccolombia;

import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.PageRequest;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.security.core.Authentication;
import com.sena.meciccolombia.mediccolombia.dao.ClienteDAO;
import com.sena.meciccolombia.mediccolombia.dao.RestauracionDAO;
import com.sena.meciccolombia.mediccolombia.security.MyUserDetails;
import com.sena.meciccolombia.mediccolombia.service.AuroraRecordSearchService;
import com.sena.meciccolombia.mediccolombia.web.search.AuroraRecordSearchController;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class AuroraRecordSearchTest {
    final RestauracionDAO r=mock(RestauracionDAO.class);
    final ClienteDAO c=mock(ClienteDAO.class);
    final AuroraRecordSearchService service=new AuroraRecordSearchService(r,c);
    final PageRequest limit=PageRequest.of(0,11);

    @Test void rejectsAmbiguousAndWildcardInput() {
        for(String kind:List.of("fecha","otro","destinos","")) assertThrows(IllegalArgumentException.class,()->service.search(kind,"1234"));
        for(String q:List.of("123","12%4","12_4","2026-12-16")) assertThrows(IllegalArgumentException.class,()->service.search("spv",q));
        for(String q:List.of("1234","A%a","A_b","A b")) assertThrows(IllegalArgumentException.class,()->service.search("nombre",q));
        assertThrows(IllegalArgumentException.class,()->service.search("documento","12%"));
        verifyNoInteractions(r,c);
    }
    @Test void suffixIsBoundedAndDoesNotPickOneOfMultipleMatches() {
        List<Object[]> rows=new ArrayList<>();
        for(long i=1;i<=11;i++) rows.add(new Object[]{i,"100"+i+"2790","Tienda"});
        when(r.buscarSpvSufijo("2790",limit)).thenReturn(rows);
        var result=service.search("spv","2790");
        assertEquals(10,result.results().size());assertTrue(result.truncated());
        assertEquals("restauracion-detalle",result.results().get(0).destinationId());
        assertEquals("1",result.results().get(0).id());
        verifyNoInteractions(c);
    }
    @Test void exactSpvAndDocumentAreDistinct() {
        when(r.buscarSpvExacto("5394000002790",limit)).thenReturn(List.<Object[]>of(new Object[]{7L,"5394000002790","Tienda"}));
        when(c.buscarDocumentoGlobal("1234567890",limit)).thenReturn(List.<Object[]>of(new Object[]{8L,"Cliente de prueba","1234567890"}));
        assertEquals("7",service.search("spv","5394000002790").results().get(0).id());
        var item=service.search("documento","1234567890").results().get(0);
        assertEquals("cliente-detalle",item.destinationId());assertEquals("••••7890",item.detail());
        assertFalse(item.toString().contains("1234567890"));
        verify(r,never()).buscarSpvSufijo(anyString(),any());
    }
    @Test void nameUsesOnlyClientQueryAndMasksShortDocument() {
        when(c.buscarNombreGlobal("María",limit)).thenReturn(List.<Object[]>of(new Object[]{9L,"María Prueba","1234"}));
        assertEquals("••••",service.search("nombre","María").results().get(0).detail());
        verifyNoInteractions(r);
    }
    @Test void emptyIsNotAnError() {
        when(r.buscarSpvSufijo("9999",limit)).thenReturn(List.of());
        var result=service.search("spv","9999");assertTrue(result.results().isEmpty());assertFalse(result.truncated());
    }
    @Test void sessionAndScopeRequiredAndRateBounded() {
        var api=new AuroraRecordSearchController(service);
        var req=new MockHttpServletRequest();
        var auth=mock(Authentication.class);var actor=mock(MyUserDetails.class);
        when(auth.isAuthenticated()).thenReturn(true);when(auth.getPrincipal()).thenReturn(actor);
        when(actor.isEnabled()).thenReturn(true);when(actor.getId()).thenReturn(1L);when(actor.getRol()).thenReturn("USER");
        assertEquals(403,api.search("spv","2790","scope",null,req).getStatusCode().value());
        assertEquals(403,api.search("spv","2790","scope",auth,req).getStatusCode().value());
        var session=req.getSession();session.setAttribute("aurora.continuity.scope","scope");session.setAttribute("aurora.continuity.scope.owner","2:USER");
        assertEquals(403,api.search("spv","2790","scope",auth,req).getStatusCode().value());
        session.setAttribute("aurora.continuity.scope.owner","1:USER");
        assertEquals(403,api.search("spv","2790","old",auth,req).getStatusCode().value());
        assertEquals(400,api.search("otro","2790","scope",auth,req).getStatusCode().value());
        verifyNoInteractions(r,c);
        when(r.buscarSpvSufijo("2790",limit)).thenReturn(List.of());
        var response=api.search("spv","2790","scope",auth,req);
        assertEquals(200,response.getStatusCode().value());assertEquals("no-store",response.getHeaders().getCacheControl());
        session.setAttribute("aurora.search.last",System.currentTimeMillis());
        assertEquals(429,api.search("spv","2790","scope",auth,req).getStatusCode().value());
        verify(r,times(1)).buscarSpvSufijo("2790",limit);
    }
}
