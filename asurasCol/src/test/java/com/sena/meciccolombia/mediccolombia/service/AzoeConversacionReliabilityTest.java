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
}
