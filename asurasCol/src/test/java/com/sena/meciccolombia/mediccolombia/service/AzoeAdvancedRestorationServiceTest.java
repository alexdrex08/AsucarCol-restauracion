package com.sena.meciccolombia.mediccolombia.service;

import java.time.*;
import java.util.*;
import java.util.stream.IntStream;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class AzoeAdvancedRestorationServiceTest {
    final LocalDate hoy=LocalDate.of(2026,12,23);
    final IRestauracionService rest=mock(IRestauracionService.class);
    final AzoeEscrituras write=mock(AzoeEscrituras.class);
    final ClienteService clientes=mock(ClienteService.class);
    final AzoeService svc=new AzoeService(null,null,rest,clientes,null,null,new AzoeOperaciones(rest,write));
    final AzoeService.Conversacion chat=new AzoeService.Conversacion();
    final AzoeRecuento.Filtro rango=new AzoeRecuento.Filtro(null,null,null,hoy.minusDays(6),hoy,null);
    final List<AzoeResultSelection.Ref> refs=IntStream.rangeClosed(1,10).mapToObj(i->new AzoeResultSelection.Ref(i,"53940000000"+(i<10?"0"+i:i))).toList();
    @BeforeEach void setup(){
        chat.identificar(7L,"Prueba");
        when(rest.estadosAzoe()).thenReturn(List.of(new AzoeRecuento.Estado(3L,"Tienda"),new AzoeRecuento.Estado(2L,"Garantía")));
    }
    AzoeService.Respuesta ask(String q){return svc.consultar(chat,q,YearMonth.from(hoy),null,hoy);}
    String value(AzoeService.Respuesta r,String key){return r.datos().stream().filter(d->d.etiqueta().equals(key)).findFirst().orElseThrow().valor();}
    void list(long total,List<AzoeResultSelection.Ref> complete){
        var page=refs.subList(0,8).stream().map(r->new AzoeRecuento.Fila(r.id(),r.spv(),"Cliente de prueba",hoy.atStartOfDay())).toList();
        when(rest.consultarAzoe(rango,0)).thenReturn(new AzoeRecuento.Pagina(total,true,page));
        when(rest.referenciasAzoe(rango)).thenReturn(complete);
    }
    @Test void countsAndPartialPeriods(){
        var own=new AzoeRecuento.Filtro(7L,2L,"Garantía",LocalDate.of(2026,12,1),hoy,null);
        when(rest.contarAzoe(own)).thenReturn(19L);
        var answer=ask("Cuántas restauraciones he subido en garantía entre 2026-12-01 y 2026-12-31");
        assertEquals("Recuento de restauraciones",answer.titulo());
        assertEquals("19",value(answer,"Total"));assertTrue(answer.mensaje().contains("periodo parcial"));
        verify(rest).contarAzoe(own);
        when(rest.gruposEstadoAzoe(own)).thenReturn(List.of(new AzoeRecuento.GrupoEstado(2L,"Garantía",19)));
        assertEquals("19",value(ask("Y por estado"),"Garantía"));
        verifyNoInteractions(write);
    }
    @Test void relativeNaturalRangeUsesServerTodayAndExactFilters(){
        var annual=new AzoeRecuento.Filtro(null,null,null,LocalDate.of(2026,1,1),hoy,null);
        when(rest.contarAzoe(annual)).thenReturn(37L);
        var answer=ask("Restauraciones entre el 1 de enero de 2026 hasta hoy");
        assertEquals("Recuento de restauraciones",answer.titulo());
        assertEquals("37",value(answer,"Total"));
        assertTrue(answer.mensaje().contains("periodo parcial"));
        verify(rest).contarAzoe(annual);
        var own=new AzoeRecuento.Filtro(7L,2L,"Garantía",hoy.minusDays(1),hoy,null);
        when(rest.contarAzoe(own)).thenReturn(4L);
        assertEquals("4",value(ask("Cuántas restauraciones he hecho en Garantía desde ayer hasta hoy"),"Total"));
        verify(rest).contarAzoe(own);
        assertEquals("Aclaremos la consulta",ask("Restauraciones entre hoy y ayer").titulo());
        verifyNoMoreInteractions(write);
        verify(rest, times(2)).contarAzoe(any());
    }
    @Test void equivalentComparisonAndZeroBase(){
        var first=new AzoeRecuento.Filtro(null,null,null,LocalDate.of(2026,12,1),LocalDate.of(2026,12,22),null);
        var second=new AzoeRecuento.Filtro(null,null,null,LocalDate.of(2026,11,1),LocalDate.of(2026,11,22),null);
        when(rest.contarAzoe(first)).thenReturn(12L);when(rest.contarAzoe(second)).thenReturn(0L);
        var a=ask("Compara restauraciones este mes con el mes pasado");
        assertEquals("Comparación de restauraciones",a.titulo());assertEquals("12",value(a,"Restauraciones · primero"));
        assertTrue(value(a,"Variación").contains("base cero"));assertTrue(a.mensaje().contains("no incluye hoy"));
        verify(rest).contarAzoe(first);verify(rest).contarAzoe(second);verifyNoInteractions(write);
    }
    @Test void actualPageAndExactSetNeverExpand(){
        list(10,refs);
        var l=ask("Lista de restauraciones de los últimos 7 días");
        assertEquals("Lista de restauraciones",l.titulo());assertTrue(l.sugerencias().contains("Seleccionar conjunto completo"));
        assertEquals("8",value(ask("Seleccionar página actual"),"Seleccionadas"));
        assertEquals("8",value(ask("Excluye SPV "+refs.get(9).spv()),"Seleccionadas"));
        assertEquals("7",value(ask("Excluye SPV "+refs.get(0).spv()),"Seleccionadas"));
        assertEquals("10",value(ask("Seleccionar conjunto completo"),"Seleccionadas"));
        assertEquals("1",value(ask("Solo SPV "+refs.get(9).spv()),"Seleccionadas"));
        when(rest.estadosReferenciasAzoe(List.of(10L))).thenReturn(List.of(new AzoeRecuento.EstadoReferencia(10,refs.get(9).spv(),3L)));
        assertEquals("1",value(ask("Cuántas de la selección están en Tienda"),"En Tienda"));
        assertEquals("Operación no ejecutada",ask("Cambia esas restauraciones a Garantía").titulo());
        verify(rest,times(1)).referenciasAzoe(rango);verify(rest).estadosReferenciasAzoe(List.of(10L));verifyNoInteractions(write);
        chat.vista(Instant.now().plusSeconds(301));
        assertTrue(ask("Ver selección").mensaje().contains("Primero elige"));
    }
    @Test void oversizedAndInconsistentSetsAreNotOffered(){
        list(201,refs);
        assertFalse(ask("Lista de restauraciones de los últimos 7 días").sugerencias().contains("Seleccionar conjunto completo"));
        assertEquals("8",value(ask("Seleccionar página actual"),"Seleccionadas"));
        verify(rest,never()).referenciasAzoe(any());
        var altered=new ArrayList<>(refs);Collections.swap(altered,0,1);list(10,altered);
        assertFalse(ask("Lista de restauraciones de los últimos 7 días").sugerencias().contains("Seleccionar conjunto completo"));
        assertTrue(ask("Seleccionar conjunto completo").mensaje().contains("No hay"));
        chat.identificar(8L,"Otra cuenta");assertTrue(ask("Ver selección").mensaje().contains("Primero elige"));
        verifyNoInteractions(write);
    }
}
