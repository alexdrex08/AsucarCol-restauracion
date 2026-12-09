package com.sena.meciccolombia.mediccolombia.service;
import java.time.*;
import java.util.*;
import org.junit.jupiter.api.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import com.sena.meciccolombia.mediccolombia.web.dto.response.RestauracionResumenDTO;
class AzoeLotesTest {
    IRestauracionService rest=mock(IRestauracionService.class);
    AzoeEscrituras write=mock(AzoeEscrituras.class);
    AzoeOperaciones ops=new AzoeOperaciones(rest,write);
    AzoeOperaciones.Flujo f=new AzoeOperaciones.Flujo();
    LocalDate hoy=LocalDate.of(2026,12,7);
    AzoeService.Respuesta q(String s){return ops.procesar(f,s,7L,hoy,null);}
    String spv(String suf){return "539400000"+suf;}
    @BeforeEach void datos(){
        when(rest.estadosAzoe()).thenReturn(List.of(new AzoeRecuento.Estado(1L,"Borrador"),new AzoeRecuento.Estado(2L,"Garantía"),new AzoeRecuento.Estado(3L,"Tienda"),new AzoeRecuento.Estado(8L,"Validación")));
        String[] suf={"2947","2803","2943"};
        for(int i=0;i<suf.length;i++){long id=i+1;String full=spv(suf[i]);var dto=RestauracionResumenDTO.builder().id(id).numeroSpv(full).nombreCliente("Prueba").estadoActual("Borrador").build();
            when(rest.buscarPorSufijoSpv(suf[i])).thenReturn(List.of(dto));when(rest.buscarPorSpv(full)).thenReturn(Optional.of(dto));
            when(write.estado(id)).thenReturn(new AzoeEscrituras.Estado(id,full,"Borrador",id,false));when(write.guias(id)).thenReturn(List.of("GUIA-1"));}
    }
    @Test void exportacionExacta(){
        var r=q("expórtame todas las restauraciones en estado tienda que solo muestre el spv, el tipo de producto, el nombre del cliente y la fecha en la que se registró");
        assertEquals("Imprimible preparado",r.titulo());
        assertTrue(r.enlaces().get(0).ruta().contains("estado=3"));
        assertTrue(r.enlaces().get(0).ruta().contains("columnas=creacion"));
        assertFalse(r.enlaces().get(0).ruta().contains("columnas=estado"));
        verifyNoInteractions(write);
    }
    @Test void exportacionAbreviadaYFechaAmbigua(){
        var r=q("2947, 2803, 2943 con datos cliente, fecha, spv y tipo producto");
        if(r.mensaje().contains("son SPV"))r=q("Son SPV");
        assertTrue(r.mensaje().contains("Qué fecha"));
        r=q("Fecha de creación");assertEquals("Imprimible preparado",r.titulo());
        assertTrue(r.enlaces().get(0).ruta().contains(spv("2947")));
        assertTrue(r.enlaces().get(0).ruta().contains("columnas=creacion"));
    }
    @Test void loteCompletoConExcepcionYTokenUnico(){
        var r=q("SPV 2947 2803 2943 cambiar a Garantía con observación de producto enviado menos el spv 2803 con observación se reenvía a taller interno");
        assertEquals("Operación · confirmar",r.titulo());assertEquals(3,r.datos().size());
        assertTrue(r.datos().stream().anyMatch(d->d.etiqueta().endsWith("2803")&&d.valor().contains("se reenvía a taller interno")));
        verify(write,never()).guardarLote(anyList(),anyLong(),anyString(),anyLong());
        String token=r.opciones().get(0).valor();
        assertEquals("Lote actualizado",q(token).titulo());
        q(token);verify(write,times(1)).guardarLote(argThat(xs->xs.size()==3),eq(2L),eq("Garantía"),eq(7L));
    }
    @Test void loteFaltaGuia(){
        when(write.guias(2L)).thenReturn(List.of());
        var r=q("SPV 2947 2803 2943 cambiar a Garantía sin observaciones");
        assertTrue(r.mensaje().contains("Falta guía"));
        r=q("guía ABC-123");assertEquals("Operación · confirmar",r.titulo());
        q("cancelar");verify(write,never()).guardarLote(anyList(),anyLong(),anyString(),anyLong());
    }
    @Test void ambiguedadNoEscribe(){
        var d=RestauracionResumenDTO.builder().id(9L).numeroSpv("1111000002947").nombreCliente("Otro").estadoActual("Borrador").build();
        // Resolver el resultado del mock antes de iniciar otro stubbing.
        var original=rest.buscarPorSpv(spv("2947")).orElseThrow();
        when(rest.buscarPorSufijoSpv("2947")).thenReturn(List.of(original,d));
        assertTrue(q("SPV 2947 2803 cambiar a Garantía sin observaciones").titulo().contains("elegir"));
        q("cancelar");verify(write,never()).guardarLote(anyList(),anyLong(),anyString(),anyLong());
    }
    @Test void inventarioFisicoNoConfundeValidacionConTienda(){
        var r=q("exporta inventario físico con columnas spv y estado");
        assertTrue(r.enlaces().get(0).ruta().contains("fisico=true"));
        assertFalse(r.enlaces().get(0).ruta().contains("&estado="));
    }
    @Test void marcacionesColumnas(){
        var r=q("exporta marcaciones de hoy con columnas fecha, tipo A y venta");
        assertEquals("Imprimible preparado",r.titulo());assertTrue(r.enlaces().get(0).ruta().contains("modulo=marcaciones"));
    }
}
