package com.sena.meciccolombia.mediccolombia;

import com.sena.meciccolombia.mediccolombia.dao.MarcacionDiariaDAO;
import com.sena.meciccolombia.mediccolombia.dao.PresupuestoMarcacionDAO;
import com.sena.meciccolombia.mediccolombia.domain.MarcacionDiaria;
import com.sena.meciccolombia.mediccolombia.domain.PresupuestoMarcacion;
import com.sena.meciccolombia.mediccolombia.security.MyUserDetails;
import com.sena.meciccolombia.mediccolombia.service.AuroraWidgetReadService;
import com.sena.meciccolombia.mediccolombia.service.MarcacionService;
import com.sena.meciccolombia.mediccolombia.web.widgets.AuroraWidgetReadController;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.security.core.Authentication;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static com.sena.meciccolombia.mediccolombia.service.AuroraWidgetReadService.*;

class AuroraWidgetReadTest {
    private final LocalDate today=LocalDate.of(2026,12,16),sunday=today.minusDays(3);
    private final MarcacionService marcaciones=mock(MarcacionService.class);
    private final MarcacionDiariaDAO days=mock(MarcacionDiariaDAO.class);
    private final PresupuestoMarcacionDAO budgets=mock(PresupuestoMarcacionDAO.class);
    private final AuroraWidgetReadService service=new AuroraWidgetReadService(marcaciones,days,budgets);
    private final List<String> types=List.of(TODAY,BUDGET,PROGRESS);
    private MarcacionDiaria day(LocalDate date,int a,int b) {
        var d=new MarcacionDiaria();d.setFecha(date);d.setCantidadA(a);d.setCantidadB(b);
        d.setTarifaA(15000);d.setTarifaB(27000);return d;
    }
    private PresupuestoMarcacion budget(long amount) {
        var p=new PresupuestoMarcacion();p.setValor(amount);return p;
    }
    @Test void batchUsesActualHistoricalTariffsAndCurrentCommercialWeek() {
        when(marcaciones.tienda()).thenReturn("1234");
        var current=day(today,2,1);current.setTarifaA(10000);
        when(days.findByTiendaAndFechaBetweenOrderByFechaAsc("1234",sunday,today))
            .thenReturn(List.of(day(sunday,0,1),current));
        when(budgets.findByTiendaAndInicioSemana("1234",sunday)).thenReturn(Optional.of(budget(100000)));
        var values=service.read(types,today).values();
        assertEquals(types,values.stream().map(Value::typeId).toList());
        assertEquals(BigDecimal.valueOf(3),values.get(0).value());
        assertEquals(today,values.get(0).from());assertEquals(today,values.get(0).through());
        assertEquals(BigDecimal.valueOf(100000),values.get(1).value());
        assertEquals(sunday,values.get(1).from());assertEquals(sunday.plusDays(6),values.get(1).through());
        assertEquals(new BigDecimal("74.00"),values.get(2).value());
        assertEquals(2,values.get(2).registeredDays());
        verify(days,times(1)).findByTiendaAndFechaBetweenOrderByFechaAsc("1234",sunday,today);
        verify(days,never()).findByTiendaAndFecha(anyString(),any());
        verify(budgets,times(1)).findByTiendaAndInicioSemana("1234",sunday);
    }
    @Test void explicitZeroIsNotAMissingDayAndQueriesOnlyRequestedSource() {
        when(marcaciones.tienda()).thenReturn("1234");
        when(days.findByTiendaAndFecha("1234",today)).thenReturn(Optional.of(day(today,0,0)),Optional.empty());
        var zero=service.read(List.of(TODAY),today).values().get(0);
        assertEquals("ready",zero.state());assertEquals(BigDecimal.ZERO,zero.value());
        var absent=service.read(List.of(TODAY),today).values().get(0);
        assertEquals("empty",absent.state());assertNull(absent.value());assertEquals("no-record",absent.reason());
        verifyNoInteractions(budgets);
        verify(days,never()).findByTiendaAndFechaBetweenOrderByFechaAsc(anyString(),any(),any());
    }
    @Test void budgetAloneDoesNotReadDayRecordsAndZeroBudgetIsAvailable() {
        when(marcaciones.tienda()).thenReturn("1234");
        when(budgets.findByTiendaAndInicioSemana("1234",sunday)).thenReturn(Optional.of(budget(0)),Optional.empty());
        var zero=service.read(List.of(BUDGET),today).values().get(0);
        assertEquals("ready",zero.state());assertEquals(BigDecimal.ZERO,zero.value());
        var missing=service.read(List.of(BUDGET),today).values().get(0);
        assertEquals("empty",missing.state());assertEquals("missing-budget",missing.reason());assertNull(missing.value());
        verifyNoInteractions(days);
    }
    @Test void complianceDistinguishesMissingZeroAndNoRecords() {
        when(marcaciones.tienda()).thenReturn("1234");
        when(days.findByTiendaAndFechaBetweenOrderByFechaAsc("1234",sunday,today))
            .thenReturn(List.of(),List.of(),List.of(),List.of(day(today,0,0)));
        when(budgets.findByTiendaAndInicioSemana("1234",sunday))
            .thenReturn(Optional.empty(),Optional.of(budget(0)),Optional.of(budget(100)),Optional.of(budget(100)));
        assertEquals("missing-budget",service.read(List.of(PROGRESS),today).values().get(0).reason());
        assertEquals("zero-budget",service.read(List.of(PROGRESS),today).values().get(0).reason());
        var absent=service.read(List.of(PROGRESS),today).values().get(0);
        assertEquals("empty",absent.state());assertEquals(0,absent.registeredDays());assertNull(absent.value());
        var zero=service.read(List.of(PROGRESS),today).values().get(0);
        assertEquals("ready",zero.state());assertEquals(new BigDecimal("0.00"),zero.value());
    }
    @Test void storeNotConfiguredAndUnknownTypesFailWithoutReadingData() {
        when(marcaciones.tienda()).thenThrow(new IllegalArgumentException("detalle privado"));
        for(var v:service.read(types,today).values()) {
            assertEquals("unavailable",v.state());assertNull(v.value());assertEquals("store-not-configured",v.reason());
        }
        assertThrows(IllegalArgumentException.class,()->service.read(List.of("unknown"),today));
        assertThrows(IllegalArgumentException.class,()->service.read(List.of(TODAY,TODAY),today));
        assertThrows(IllegalArgumentException.class,()->service.read(List.of(),today));
        verifyNoInteractions(days,budgets);
    }
    private Authentication actor(long id,String role) {
        var auth=mock(Authentication.class);var user=mock(MyUserDetails.class);
        when(auth.isAuthenticated()).thenReturn(true);when(auth.getPrincipal()).thenReturn(user);
        when(user.isEnabled()).thenReturn(true);when(user.getId()).thenReturn(id);when(user.getRol()).thenReturn(role);
        return auth;
    }
    @Test void endpointChecksScopeAndRejectsUnrequestedFieldsAndRapidReads() {
        var reader=mock(AuroraWidgetReadService.class);var api=new AuroraWidgetReadController(reader);
        var request=new MockHttpServletRequest();var auth=actor(1,"EMPLEADO");
        assertEquals(403,api.read(types,"scope",null,request).getStatusCode().value());
        assertEquals(403,api.read(types,"scope",auth,request).getStatusCode().value());
        var session=request.getSession();session.setAttribute("aurora.continuity.scope","scope");
        session.setAttribute("aurora.continuity.scope.owner","2:EMPLEADO");
        assertEquals(403,api.read(types,"scope",auth,request).getStatusCode().value());
        session.setAttribute("aurora.continuity.scope.owner","1:EMPLEADO");
        assertEquals(403,api.read(types,"other",auth,request).getStatusCode().value());
        assertEquals(400,api.read(List.of(TODAY,"other"),"scope",auth,request).getStatusCode().value());
        request.setParameter("store","9999");
        assertEquals(400,api.read(types,"scope",auth,request).getStatusCode().value());
        request.removeParameter("store");
        verifyNoInteractions(reader);
        when(reader.read(eq(types),any(LocalDate.class))).thenReturn(new Result(List.of()));
        var result=api.read(types,"scope",auth,request);
        assertEquals(200,result.getStatusCode().value());assertEquals("no-store",result.getHeaders().getCacheControl());
        session.setAttribute("aurora.widgets.last",System.currentTimeMillis());
        assertEquals(429,api.read(types,"scope",auth,request).getStatusCode().value());
        verify(reader,times(1)).read(eq(types),any(LocalDate.class));
    }
    @Test void changedSessionAndBackendFailureNeverReturnAggregates() {
        var reader=mock(AuroraWidgetReadService.class);var api=new AuroraWidgetReadController(reader);
        var request=new MockHttpServletRequest();var auth=actor(1,"ADMIN");var session=request.getSession();
        session.setAttribute("aurora.continuity.scope","scope");session.setAttribute("aurora.continuity.scope.owner","1:ADMIN");
        when(reader.read(eq(types),any(LocalDate.class))).thenAnswer(inv->{
            session.setAttribute("aurora.continuity.scope","new-scope");return new Result(List.of());
        });
        var changed=api.read(types,"scope",auth,request);
        assertEquals(403,changed.getStatusCode().value());assertNull(changed.getBody());
        session.removeAttribute("aurora.widgets.last");
        when(reader.read(eq(types),any(LocalDate.class))).thenThrow(new IllegalStateException("privado"));
        var failed=api.read(types,"new-scope",auth,request);
        assertEquals(503,failed.getStatusCode().value());assertNull(failed.getBody());assertEquals("no-store",failed.getHeaders().getCacheControl());
    }
}
