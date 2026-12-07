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
}
