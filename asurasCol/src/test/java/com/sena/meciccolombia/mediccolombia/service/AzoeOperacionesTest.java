package com.sena.meciccolombia.mediccolombia.service;
import java.time.LocalDate;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
class AzoeOperacionesTest {
    private final IRestauracionService rest=mock(IRestauracionService.class);
    private final AzoeEscrituras escrituras=mock(AzoeEscrituras.class);
    private final AzoeOperaciones operaciones=new AzoeOperaciones(rest,escrituras);
    private final LocalDate hoy=LocalDate.of(2026,12,6);
    private final AzoeOperaciones.Flujo f=new AzoeOperaciones.Flujo();
    private AzoeService.Respuesta q(String s){return operaciones.procesar(f,s,7L,hoy,null);}
    @Test void sumaSinSobrescribirOtroTipoYConfirmacionDeUnSoloUso(){
        var v=new AzoeEscrituras.Venta("5394",hoy,1L,2L,3,4,15000,27000);
        when(escrituras.venta(hoy)).thenReturn(v);
        assertTrue(q("hoy vendí 15 marcaciones").mensaje().contains("Tipo")||f.paso.equals("tipo"));
        q("tipo A");
        var preview=q("sumar");
        assertTrue(preview.titulo().contains("confirmar"));
        verify(escrituras,never()).guardarVenta(any(),anyInt(),anyInt(),anyLong());
        String token=preview.opciones().get(0).valor();
        assertEquals("Marcaciones guardadas",q(token).titulo());
        q(token);
        verify(escrituras,times(1)).guardarVenta(v,18,4,7L);
    }
    @Test void cancelacionNoEscribe(){
        q("hoy vendí 15 marcaciones");
        q("cancelar");
        verifyNoInteractions(escrituras);
    }
    @Test void noConfirmaSinBorrador(){
        assertEquals("Operación no ejecutada",q("confirmar abc").titulo());
        verifyNoInteractions(escrituras);
    }

    @Test void vistaPreviaNoRenuevaTokenNiCaducidad(){
        var v=new AzoeEscrituras.Venta("5394",hoy,null,null,0,0,15000,27000);
        when(escrituras.venta(hoy)).thenReturn(v);
        var r=q("hoy vendí 15 marcaciones tipo A");
        String token=r.opciones().get(0).valor();var vence=f.vence;
        assertEquals(token,q("¿cuánto vendí hoy?").opciones().get(0).valor());
        assertEquals(token,q("confirmar 00000000000000000000000000000000").opciones().get(0).valor());
        assertEquals(vence,f.vence);
        verify(escrituras,never()).guardarVenta(any(),anyInt(),anyInt(),anyLong());
        f.vence=java.time.Instant.now().minusSeconds(1);
        assertEquals("Operación no ejecutada",q(token).titulo());
        verify(escrituras,never()).guardarVenta(any(),anyInt(),anyInt(),anyLong());
    }
    @Test void noConfirmaVentaDelDiaAnteriorNiDeOtraCuenta(){
        var v=new AzoeEscrituras.Venta("5394",hoy,null,null,0,0,15000,27000);
        when(escrituras.venta(hoy)).thenReturn(v);
        String token=q("hoy vendí 15 marcaciones tipo A").opciones().get(0).valor();
        assertEquals("Operación no ejecutada",operaciones.procesar(f,token,7L,hoy.plusDays(1),null).titulo());
        token=q("hoy vendí 15 marcaciones tipo A").opciones().get(0).valor();
        assertEquals("Operación no ejecutada",operaciones.procesar(f,token,8L,hoy,null).titulo());
        verify(escrituras,never()).guardarVenta(any(),anyInt(),anyInt(),anyLong());
    }
    @Test void observacionNoConvierteCambioIndividualEnLoteOExportacion(){
        String raw="cambia estado SPV 2790 a tienda con observación cliente menciona Excel y SPV 9999";
        String alcance=AzoeLotes.alcanceOperacion(raw);
        assertFalse(AzoeLotes.exporta(alcance));
        assertFalse(AzoeLotes.lote(alcance));
        assertEquals(java.util.List.of("2790"),AzoeLotes.numeros(alcance));
        when(rest.buscarPorSufijoSpv("2790")).thenReturn(java.util.List.of());
        assertEquals("Operación no ejecutada",q(raw).titulo());
        verify(rest).buscarPorSufijoSpv("2790");
        verify(rest,never()).buscarPorSufijoSpv("9999");
        verifyNoInteractions(escrituras);
    }
}
