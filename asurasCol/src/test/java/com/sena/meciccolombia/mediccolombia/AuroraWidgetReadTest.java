package com.sena.meciccolombia.mediccolombia;

import com.sena.meciccolombia.mediccolombia.dao.MarcacionDiariaDAO;
import com.sena.meciccolombia.mediccolombia.dao.RestauracionDAO;
import com.sena.meciccolombia.mediccolombia.dao.AlertaRestauracionDAO;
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
    private final RestauracionDAO restorations=mock(RestauracionDAO.class);
    private final AlertaRestauracionDAO alerts=mock(AlertaRestauracionDAO.class);
    private final AuroraWidgetReadService service=new AuroraWidgetReadService(marcaciones,days,budgets,restorations,alerts);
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
    @Test void commercialStatisticsUseRecordedSalesAndEquivalentElapsedPeriods(){
        when(marcaciones.tienda()).thenReturn("1234");
        when(days.findByTiendaAndFechaBetweenOrderByFechaAsc("1234",sunday,today)).thenReturn(List.of(day(sunday,0,1),day(today,2,1)));
        when(days.findByTiendaAndFechaBetweenOrderByFechaAsc("1234",sunday.minusWeeks(1),today.minusWeeks(1))).thenReturn(List.of(day(sunday.minusWeeks(1),1,0)));
        when(budgets.findByTiendaAndInicioSemana("1234",sunday)).thenReturn(Optional.of(budget(100000)));
        var v=service.read(List.of(SALES,REMAINING,COMPARISON),today).values();
        assertEquals(BigDecimal.valueOf(84000),v.get(0).value());
        assertEquals(List.of(new SeriesPoint(sunday.toString(),27000),new SeriesPoint(today.toString(),57000)),v.get(0).series());
        assertEquals(BigDecimal.valueOf(16000),v.get(1).value());
        assertEquals(List.of(new SeriesPoint("Actual",84000,2),new SeriesPoint("Anterior",15000,1)),v.get(2).series());
        for(var item:v){assertEquals(sunday,item.from());assertEquals(today,item.through());assertEquals(2,item.registeredDays());}
        verify(days,times(1)).findByTiendaAndFechaBetweenOrderByFechaAsc("1234",sunday,today);
        verify(days,times(1)).findByTiendaAndFechaBetweenOrderByFechaAsc("1234",sunday.minusWeeks(1),today.minusWeeks(1));
        verify(budgets,times(1)).findByTiendaAndInicioSemana("1234",sunday);
    }
    @Test void commercialStatisticsDistinguishZeroAndMissing(){
        when(marcaciones.tienda()).thenReturn("1234");
        when(days.findByTiendaAndFechaBetweenOrderByFechaAsc("1234",sunday,today)).thenReturn(List.of(),List.of(day(today,0,0)));
        when(budgets.findByTiendaAndInicioSemana("1234",sunday)).thenReturn(Optional.of(budget(0)));
        var empty=service.read(List.of(SALES,REMAINING,COMPARISON),today).values();
        assertEquals("no-records",empty.get(0).reason());assertNull(empty.get(0).series());
        assertEquals("zero-budget",empty.get(1).reason());assertEquals("no-records",empty.get(2).reason());
        var zero=service.read(List.of(SALES,REMAINING,COMPARISON),today).values();
        assertEquals(BigDecimal.ZERO,zero.get(0).value());assertEquals(1,zero.get(0).registeredDays());
        assertEquals("comparison-incomplete",zero.get(2).reason());assertNull(zero.get(2).value());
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
    @Test void restorationWidgetsUseScalarCountsAndActualCommercialDates() {
        when(restorations.widgetCountsByFinalState()).thenReturn(List.of(new Object[]{false,3L},new Object[]{true,5L}));
        when(alerts.countByResueltaFalse()).thenReturn(2L);
        when(restorations.countByActivoTrueAndFechaCreacionGreaterThanEqualAndFechaCreacionLessThan(sunday.atStartOfDay(),today.plusDays(1).atStartOfDay())).thenReturn(4L);
        var values=service.read(List.of(PENDING,ALERTS,CREATED,COMPLETION),today).values();
        assertEquals(List.of(BigDecimal.valueOf(3),BigDecimal.valueOf(2),BigDecimal.valueOf(4),new BigDecimal("62.50")),values.stream().map(Value::value).toList());
        assertEquals(sunday,values.get(2).from()); assertEquals(today,values.get(2).through());
        verify(restorations,times(1)).widgetCountsByFinalState();verifyNoInteractions(marcaciones,days,budgets);
    }
    @Test void emptyRestorationsAndMissingStoreDoNotInventValues() {
        when(restorations.widgetCountsByFinalState()).thenReturn(List.of());
        when(marcaciones.tienda()).thenThrow(new IllegalArgumentException());
        var v=service.read(List.of(TODAY,PENDING,COMPLETION),today).values();
        assertEquals("store-not-configured",v.get(0).reason()); assertEquals(BigDecimal.ZERO,v.get(1).value());
        assertEquals("no-restorations",v.get(2).reason()); assertNull(v.get(2).value());
        verifyNoInteractions(days,budgets,alerts);
    }
    @Test void onlyRequestedRestorationQueriesExecute() {
        when(alerts.countByResueltaFalse()).thenReturn(0L);
        assertEquals(BigDecimal.ZERO,service.read(List.of(ALERTS),today).values().get(0).value());
        verifyNoInteractions(restorations,marcaciones,days,budgets);
    }
    @Test void recentAndDeliveredAreBoundedMaskedAndReadOnly() throws Exception {
        var page=org.springframework.data.domain.PageRequest.of(0,5);
        when(restorations.widgetRecent(today.plusDays(1).atStartOfDay(),page)).thenReturn(List.of(
            new Object[]{11L,"1234567890","En taller",today.atTime(10,0)},
            new Object[]{12L,"1234","Finalizado",today.minusDays(1).atStartOfDay()}));
        when(restorations.countByActivoTrueAndFechaEntregaGreaterThanEqualAndFechaEntregaLessThan(today.atStartOfDay(),today.plusDays(1).atStartOfDay())).thenReturn(7L);
        var values=service.read(List.of(RECENT,DELIVERED),today).values();
        assertEquals(BigDecimal.valueOf(2),values.get(0).value());
        assertEquals(List.of(new Recent(11L,"7890","En taller",today),new Recent(12L,"—","Finalizado",today.minusDays(1))),values.get(0).rows());
        assertEquals(BigDecimal.valueOf(7),values.get(1).value());
        assertNull(values.get(1).rows());
        var mapper=new com.fasterxml.jackson.databind.ObjectMapper().findAndRegisterModules();
        var json=mapper.writeValueAsString(values);
        assertFalse(json.contains("1234567890"));
        assertFalse(mapper.readTree(json).get(1).has("rows"));
        verify(restorations).widgetRecent(today.plusDays(1).atStartOfDay(),page);
        verifyNoInteractions(marcaciones,days,budgets,alerts);
    }
    @Test void emptyRecentAndDeliveriesAreValidZeros() {
        when(restorations.widgetRecent(eq(today.plusDays(1).atStartOfDay()),any())).thenReturn(List.of());
        var values=service.read(List.of(RECENT,DELIVERED),today).values();
        assertEquals(BigDecimal.ZERO,values.get(0).value());
        assertTrue(values.get(0).rows().isEmpty());
        assertEquals(BigDecimal.ZERO,values.get(1).value());
    }
    @Test void weeklyDeliveriesUseActualCommercialInterval(){
        when(restorations.countByActivoTrueAndFechaEntregaGreaterThanEqualAndFechaEntregaLessThan(sunday.atStartOfDay(),today.plusDays(1).atStartOfDay())).thenReturn(9L);
        var v=service.read(List.of(DELIVERED_WEEK),today).values().get(0);
        assertEquals(BigDecimal.valueOf(9),v.value());assertEquals(sunday,v.from());assertEquals(today,v.through());
        verify(restorations).countByActivoTrueAndFechaEntregaGreaterThanEqualAndFechaEntregaLessThan(sunday.atStartOfDay(),today.plusDays(1).atStartOfDay());
        verifyNoInteractions(marcaciones,days,budgets,alerts);
    }
    @Test void chartCategoriesKeepTotalsAndBoundOtherWithoutExposingRecords() throws Exception {
        when(restorations.widgetCountsByStateName()).thenReturn(List.of(
            new Object[]{"En taller",7L},new Object[]{"Entregado",5L},new Object[]{"En tienda",4L},
            new Object[]{"Devuelto",3L},new Object[]{"Pendiente",2L},new Object[]{null,1L}));
        when(restorations.widgetCountsByTypeName()).thenReturn(List.of(new Object[]{"Costura",4L},new Object[]{" Costura ",2L}));
        var v=service.read(List.of(STATES,KINDS),today).values();
        assertEquals(BigDecimal.valueOf(22),v.get(0).value());
        assertEquals(List.of(new SeriesPoint("En taller",7),new SeriesPoint("Entregado",5),
            new SeriesPoint("En tienda",4),new SeriesPoint("Devuelto",3),new SeriesPoint("Otros",3)),v.get(0).series());
        assertEquals(List.of(new SeriesPoint("Costura",6)),v.get(1).series());
        assertNull(v.get(0).rows());assertEquals(today,v.get(0).from());
        var mapper=new com.fasterxml.jackson.databind.ObjectMapper().findAndRegisterModules();
        com.fasterxml.jackson.databind.JsonNode json=mapper.valueToTree(v.get(0));
        assertTrue(json.has("series"));assertFalse(json.has("rows"));
        verify(restorations).widgetCountsByStateName();verify(restorations).widgetCountsByTypeName();
        verifyNoMoreInteractions(restorations);verifyNoInteractions(marcaciones,days,budgets,alerts);
    }
    @Test void sevenDayChartFillsZeroDaysAndReusesCountsForCommercialWeek(){
        when(restorations.widgetDailyCreated(today.minusDays(6).atStartOfDay(),today.plusDays(1).atStartOfDay())).thenReturn(List.of(
            new Object[]{2026,12,10,3L},new Object[]{2026,12,13,2L},new Object[]{2026,12,16,5L}));
        var v=service.read(List.of(TREND,CREATED),today).values();
        assertEquals(BigDecimal.TEN,v.get(0).value());assertEquals(today.minusDays(6),v.get(0).from());
        assertEquals(List.of(3L,0L,0L,2L,0L,0L,5L),v.get(0).series().stream().map(SeriesPoint::count).toList());
        assertEquals(BigDecimal.valueOf(7),v.get(1).value());assertNull(v.get(1).series());
        verify(restorations).widgetDailyCreated(today.minusDays(6).atStartOfDay(),today.plusDays(1).atStartOfDay());
        verifyNoMoreInteractions(restorations);verifyNoInteractions(marcaciones,days,budgets,alerts);
    }
    @Test void emptyChartsAndCalendarBoundaryUseActualZeros(){
        var date=LocalDate.of(2027,1,2);
        when(restorations.widgetDailyCreated(date.minusDays(6).atStartOfDay(),date.plusDays(1).atStartOfDay())).thenReturn(List.of());
        when(restorations.widgetCountsByStateName()).thenReturn(List.of());
        var v=service.read(List.of(TREND,STATES),date).values();
        assertEquals(7,v.get(0).series().size());assertEquals("2026-12-27",v.get(0).series().get(0).label());
        assertEquals("2027-01-02",v.get(0).series().get(6).label());
        assertEquals(BigDecimal.ZERO,v.get(0).value());assertEquals(BigDecimal.ZERO,v.get(1).value());assertTrue(v.get(1).series().isEmpty());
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
