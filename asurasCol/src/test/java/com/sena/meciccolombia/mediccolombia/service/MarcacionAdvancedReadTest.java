package com.sena.meciccolombia.mediccolombia.service;
import java.time.*;
import java.util.*;
import com.sena.meciccolombia.mediccolombia.dao.*;
import com.sena.meciccolombia.mediccolombia.domain.MarcacionDiaria;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
class MarcacionAdvancedReadTest {
    final LocalDate hoy=LocalDate.of(2026,12,24);
    final MarcacionDiariaDAO dias=mock(MarcacionDiariaDAO.class);
    final PresupuestoMarcacionDAO metas=mock(PresupuestoMarcacionDAO.class);
    final MarcacionAsesorDAO asesores=mock(MarcacionAsesorDAO.class);
    final ConfiguracionSistemaService config=mock(ConfiguracionSistemaService.class);
    final MarcacionService service=new MarcacionService(dias,metas,asesores,config);
    AzoeMarkingRead.Prepared prepare(String question){
        var r=AzoeAdvancedMarking.parse(question,hoy,null);
        assertNull(r.error());return AzoeMarkingRead.prepare(r.request(),hoy);
    }
    @Test void oneStoreAndHistoricalTariffsForBothWindows(){
        when(config.obtenerValor("TIENDA_CODIGO")).thenReturn("0012","9999");
        var p=prepare("Compara ventas este mes con el mes pasado");
        var a=p.first().actual();var b=p.second().actual();
        MarcacionDiaria d=new MarcacionDiaria();d.setFecha(a.from());d.setCantidadA(2);d.setCantidadB(3);d.setTarifaA(10100);d.setTarifaB(20200);
        when(dias.findByTiendaAndFechaBetweenOrderByFechaAsc("0012",a.from(),a.untilExclusive().minusDays(1))).thenReturn(List.of(d));
        when(dias.findByTiendaAndFechaBetweenOrderByFechaAsc("0012",b.from(),b.untilExclusive().minusDays(1))).thenReturn(List.of());
        var r=service.lecturaAzoe(p);assertEquals("0012",r.store());assertEquals(80800,r.first().total().value());assertFalse(r.second().total().hasActual());
        verify(config,times(1)).obtenerValor("TIENDA_CODIGO");
        verify(dias).findByTiendaAndFechaBetweenOrderByFechaAsc("0012",a.from(),a.untilExclusive().minusDays(1));
        verify(dias).findByTiendaAndFechaBetweenOrderByFechaAsc("0012",b.from(),b.untilExclusive().minusDays(1));
        verifyNoMoreInteractions(dias);verifyNoInteractions(metas,asesores);
    }
    @Test void onlyBudgetOrNoReadBeforePeriodStarts(){
        when(config.obtenerValor("TIENDA_CODIGO")).thenReturn("0012");
        var p=prepare("Presupuesto por semana este mes comercial");var t=p.first().target();
        var r=service.lecturaAzoe(p);assertNull(r.first().total().target());
        verify(metas).findByTiendaAndInicioSemanaBetweenOrderByInicioSemanaAsc("0012",t.from(),t.untilExclusive().minusDays(1));
        var f=service.lecturaAzoe(prepare("Ventas desde mañana hasta mañana"));assertEquals(0,f.first().total().observed());
        verifyNoInteractions(dias,asesores);verifyNoMoreInteractions(metas);
    }
}
