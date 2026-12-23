package com.sena.meciccolombia.mediccolombia.service;

import java.time.*;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class AzoeConversacionReliabilityTest {
    @Test void reaperturaConVistaVigenteYCaducadaNoExponeConfirmacionesHistoricas(){
        var rest=mock(IRestauracionService.class);
        var write=mock(AzoeEscrituras.class);
        var servicio=new AzoeService(null,null,rest,null,null,null,new AzoeOperaciones(rest,write));
        var chat=new AzoeService.Conversacion();
        chat.identificar(7L,"Usuario de prueba");
        LocalDate hoy=LocalDate.of(2026,12,9);
        YearMonth mes=YearMonth.from(hoy);
        when(write.venta(hoy)).thenReturn(new AzoeEscrituras.Venta("5394",hoy,null,null,0,0,15000,27000));
        var preview=servicio.consultar(chat,"hoy vendí 15 marcaciones tipo A",mes,null,hoy);
        String token=preview.opciones().get(0).valor();
        var vigente=chat.vista();
        assertEquals(token,vigente.historial().get(vigente.historial().size()-1).respuesta().opciones().get(0).valor());
        Instant despues=Instant.now().plusSeconds(301);
        var vencida=chat.vista(despues);
        assertEquals("Operación no ejecutada",vencida.historial().get(vencida.historial().size()-1).respuesta().titulo());
        assertTrue(vencida.historial().stream().flatMap(t->t.respuesta().opciones().stream()).noneMatch(o->o.valor().startsWith("confirmar ")));
        assertEquals(vencida.historial().size(),chat.vista(despues).historial().size());
        assertEquals("Operación no ejecutada",servicio.consultar(chat,token,mes,null,hoy).titulo());
        verify(write,never()).guardarVenta(any(),anyInt(),anyInt(),anyLong());
    }

    @Test void missingExplicitSpvBlocksOldBrowserReferenceEvenWithoutClientLock(){
        var rest=mock(IRestauracionService.class);
        var write=mock(AzoeEscrituras.class);
        var servicio=new AzoeService(null,null,rest,null,null,null,new AzoeOperaciones(rest,write));
        var hoy=LocalDate.of(2026,12,23);
        var mes=YearMonth.from(hoy);
        var anterior="5394000002947";
        for(String consulta:new String[]{"SPV 9999","ubica SPV 9999"}){
            var chat=new AzoeService.Conversacion();
            chat.identificar(7L,"Usuario de prueba");
            when(rest.buscarPorSufijoSpv("9999")).thenReturn(java.util.List.of());
            assertEquals("SPV no encontrado",servicio.consultar(chat,consulta,mes,null,hoy,anterior,false).titulo());
            clearInvocations(rest);
            assertEquals("Operación no ejecutada",servicio.consultar(chat,"cambia su estado a tienda",mes,null,hoy,anterior,false).titulo());
            assertEquals("Operación no ejecutada",servicio.consultar(chat,"anota Llegó correctamente",mes,null,hoy,anterior,false).titulo());
            assertEquals("Identifica el registro",servicio.consultar(chat,"su estado",mes,null,hoy,anterior,false).titulo());
            verifyNoInteractions(rest,write);
        }
    }
    @Test void clarificationExpiresAndAccountSwitchClearsAlias(){
        var rest=mock(IRestauracionService.class);
        var write=mock(AzoeEscrituras.class);
        var sistema=mock(AzoeConsultasSistema.class);
        var servicio=new AzoeService(null,null,rest,null,null,sistema,new AzoeOperaciones(rest,write));
        var chat=new AzoeService.Conversacion();
        var hoy=LocalDate.of(2026,12,23);
        var mes=YearMonth.from(hoy);
        chat.identificar(7L,"Ana");
        chat.trato("Alias anterior");
        assertEquals("¿Qué identificador es?",servicio.consultar(chat,"1234",mes,null,hoy).titulo());
        var vencida=chat.vista(Instant.now().plusSeconds(301));
        assertEquals("Identifica el registro",vencida.historial().get(vencida.historial().size()-1).respuesta().titulo());
        assertEquals("Operación no ejecutada",servicio.consultar(chat,"anota Nota",mes,null,hoy,"5394000002947",false).titulo());
        verifyNoInteractions(rest,write);
        chat.identificar(8L,"Juan");
        var nueva=chat.vista();
        assertTrue(nueva.historial().isEmpty());
        assertTrue(nueva.bienvenida().titulo().contains("Juan"));
        assertFalse(nueva.bienvenida().titulo().contains("Alias anterior"));
    }
}
