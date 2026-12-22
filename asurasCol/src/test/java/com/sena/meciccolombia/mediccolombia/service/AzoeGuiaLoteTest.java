package com.sena.meciccolombia.mediccolombia.service;

import java.time.*;
import java.util.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import com.sena.meciccolombia.mediccolombia.web.dto.response.RestauracionResumenDTO;

class AzoeGuiaLoteTest {
    private static final String BASE="Cambia SPV 1234, 1235, 1236 y 1237 a estado Garantía";
    private static final String GUIA="12345678901";
    private static final String NOTA="Se Envía producto";
    private final IRestauracionService rest=mock(IRestauracionService.class);
    private final AzoeEscrituras write=mock(AzoeEscrituras.class);
    private final AzoeService svc=new AzoeService(null,null,rest,null,null,null,new AzoeOperaciones(rest,write));
    private final AzoeService.Conversacion chat=new AzoeService.Conversacion();
    private final LocalDate hoy=LocalDate.of(2026,12,22);
    private final List<AzoeEscrituras.Estado> estados=new ArrayList<>();
    private AzoeService.Respuesta ask(String q){return svc.consultar(chat,q,YearMonth.from(hoy),null,hoy);}
    @BeforeEach void setup(){
        chat.identificar(7L,"Prueba");
        when(rest.estadosAzoe()).thenReturn(List.of(new AzoeRecuento.Estado(1L,"Borrador"),new AzoeRecuento.Estado(2L,"Garantía"),new AzoeRecuento.Estado(3L,"Tienda")));
        for(long i=0;i<4;i++){
            String sufijo=Long.toString(1234+i),spv="539400000"+sufijo;
            var estado=new AzoeEscrituras.Estado(i+1,spv,"Borrador",10L+i,false);
            estados.add(estado);
            when(rest.buscarPorSufijoSpv(sufijo)).thenReturn(List.of(RestauracionResumenDTO.builder().id(i+1).numeroSpv(spv).build()));
            when(write.estado(i+1)).thenReturn(estado);
            when(write.guias(i+1)).thenReturn(List.of());
        }
    }
    private void noWrites(){verify(write,never()).guardarLote(anyList(),anyLong(),anyString(),anyLong());}
    @Test void compoundSentenceCreatesFourRowsWithSeparateGuideAndNote(){
        var preview=ask(BASE+" con observacion "+NOTA+" y numero de Guia "+GUIA);
        assertEquals("Operación · confirmar",preview.titulo());
        assertEquals(4,preview.datos().size());
        for(var dato:preview.datos())assertEquals("Borrador → Garantía · "+NOTA+" · Guía: "+GUIA,dato.valor());
        verify(rest,never()).buscarPorSpv(GUIA);
        noWrites();
        var expected=estados.stream().map(e->new AzoeEscrituras.FilaLote(e,List.of(),NOTA,GUIA)).toList();
        assertEquals("Lote actualizado",ask(preview.opciones().get(0).valor()).titulo());
        verify(write).guardarLote(expected,2L,"Garantía",7L);
        ask(preview.opciones().get(0).valor());
        verify(write,times(1)).guardarLote(anyList(),anyLong(),anyString(),anyLong());
    }
    @Test void guideBeforeObservationDoesNotBecomeAnotherSpv(){
        var preview=ask(BASE+" con guía "+GUIA+" y observación "+NOTA);
        assertEquals("Operación · confirmar",preview.titulo());
        assertEquals(4,preview.datos().size());
        verify(rest,never()).buscarPorSpv(GUIA);
        assertEquals("Operación no ejecutada",ask("Cancelar operación").titulo());
        noWrites();
    }
    @Test void quotedNoteRetainsLiteralGuideReference(){
        String literal=NOTA+" y número de guía "+GUIA;
        var pending=ask(BASE+" con observación \""+literal+"\"");
        assertEquals("Operación · datos pendientes",pending.titulo());
        var preview=ask("guía 22223333444");
        assertEquals("Operación · confirmar",preview.titulo());
        assertTrue(preview.datos().stream().allMatch(d->d.valor().endsWith(literal+" · Guía: 22223333444")));
        noWrites();
    }
    @Test void existingDifferentGuideRejectsWholeOperation(){
        when(write.guias(2L)).thenReturn(List.of("99999999999"));
        assertEquals("Operación no ejecutada",ask(BASE+" con observación "+NOTA+" y guía "+GUIA).titulo());
        noWrites();
    }
    @Test void existingSameGuideIsNotDuplicated(){
        when(write.guias(2L)).thenReturn(List.of(GUIA));
        var preview=ask(BASE+" sin observaciones y guía "+GUIA);
        assertEquals("Operación · confirmar",preview.titulo());
        var expected=estados.stream().map(e->e.id()==2L?new AzoeEscrituras.FilaLote(e,List.of(GUIA),null,null):new AzoeEscrituras.FilaLote(e,List.of(),null,GUIA)).toList();
        assertEquals("Lote actualizado",ask(preview.opciones().get(0).valor()).titulo());
        verify(write).guardarLote(expected,2L,"Garantía",7L);
    }
    @Test void ambiguousOrNonWarrantyGuideDoesNotSave(){
        assertEquals("Operación no ejecutada",ask(BASE+" con observación "+NOTA+" y guía 1234 y guía 5678").titulo());
        assertEquals("Operación no ejecutada",ask(BASE.replace("Garantía","Tienda")+" con observación "+NOTA+" y guía "+GUIA).titulo());
        noWrites();
    }
}
