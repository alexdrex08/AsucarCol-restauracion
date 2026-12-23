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
    @Test void observacionesPorTarjetasYComunesRestantes(){
        var r=q("SPV 2947 2803 2943 cambiar a Garantía");
        assertEquals("Operación · observaciones",r.titulo());
        r=q("observacion especifica");
        assertEquals("Operación · elegir SPV para observación",r.titulo());
        assertEquals(3,r.opciones().stream().filter(o->o.valor().startsWith("observacion spv ")).count());
        r=q(r.opciones().get(1).valor());
        assertTrue(r.mensaje().contains(spv("2803")));
        r=q("Reenvío interno");
        assertTrue(r.mensaje().contains("2 SPV"));
        r=q("observacion comun");r=q("Producto enviado");
        assertTrue(r.opciones().stream().anyMatch(o->o.valor().equals("listo")));
        r=q("listo");
        assertEquals("Operación · confirmar",r.titulo());
        assertTrue(r.datos().stream().anyMatch(d->d.etiqueta().equals(spv("2803"))&&d.valor().contains("Reenvío interno")));
        assertTrue(r.datos().stream().filter(d->!d.etiqueta().equals(spv("2803"))).allMatch(d->d.valor().contains("Producto enviado")));
        verify(write,never()).guardarLote(anyList(),anyLong(),anyString(),anyLong());
        q(r.opciones().get(0).valor());
        verify(write).guardarLote(argThat(xs->xs.stream().filter(x->x.estado().spv().equals(spv("2803"))).allMatch(x->"Reenvío interno".equals(x.observacion()))),eq(2L),eq("Garantía"),eq(7L));
    }
    @Test void dosEspecificasYSinObservacionRestante(){
        q("SPV 2947 2803 2943 cambiar a Garantía");
        q("observacion especifica");
        q("SPV 2947 observación Primera");
        var r=q("otra específica");
        assertFalse(r.opciones().stream().anyMatch(o->o.valor().endsWith(spv("2947"))));
        q("observacion spv "+spv("2803"));r=q("Segunda");
        assertTrue(r.mensaje().contains("1 SPV"));
        r=q("sin observaciones");assertEquals("Operación · observaciones listas",r.titulo());
        r=q("listo");assertEquals("Operación · confirmar",r.titulo());
        assertTrue(r.datos().stream().anyMatch(d->d.etiqueta().equals(spv("2943"))&&d.valor().contains("Sin observación")));
        q("cancelar");verify(write,never()).guardarLote(anyList(),anyLong(),anyString(),anyLong());
    }
    @Test void todasEspecificasNoSuponeObservaciones(){
        q("SPV 2947 2803 2943 cambiar a Garantía");
        q("observacion especifica");
        q("SPV 2947 observación Primera");
        q("otra específica");q("SPV 2803 observación Segunda");
        q("otra específica");
        var r=q("SPV 2943 observación Tercera");
        assertEquals("Operación · observaciones listas",r.titulo());
        r=q("listo");assertEquals("Operación · confirmar",r.titulo());
        verify(write,never()).guardarLote(anyList(),anyLong(),anyString(),anyLong());
    }
    @Test void listoSinDecidirRestantesNoConfirma(){
        q("SPV 2947 2803 2943 cambiar a Garantía");
        q("observacion especifica");q("SPV 2947 observación Primera");
        var r=q("listo");assertEquals("Operación · observaciones",r.titulo());
        verify(write,never()).guardarLote(anyList(),anyLong(),anyString(),anyLong());
    }
    @Test void observacionComunConExcepcionEscrita(){
        q("SPV 2947 2803 2943 cambiar a Garantía");
        q("observacion comun");q("Enviado");
        var r=q("SPV 2947 observación Reenvío");
        assertTrue(r.opciones().stream().anyMatch(o->o.valor().equals("mantener observacion")));
        q("mantener observacion");r=q("listo");
        assertEquals("Operación · confirmar",r.titulo());
        verify(write,never()).guardarLote(anyList(),anyLong(),anyString(),anyLong());
    }

    @Test void notasNoDeterminanAlcanceNiExportacion(){
        String n=AzoeLotes.alcanceOperacion("SPV 2947 2803 cambiar a Garantía con observación de Excel 9999");
        assertTrue(AzoeLotes.lote(n));assertFalse(AzoeLotes.exporta(n));
        assertEquals(java.util.List.of("2947","2803"),AzoeLotes.numeros(n));
        assertTrue(AzoeLotes.exporta(AzoeLotes.alcanceOperacion("exportar restauraciones con observaciones")));
    }

    @Test void guiaComunCompuestaTresSpv(){
        for(long id=1;id<=3;id++)when(write.guias(id)).thenReturn(List.of());
        var r=q("Cambia SPV 2947, 2803 y 2943 a Garantía con observación Se envía producto y número de guía 12345678901");
        assertEquals("Operación · confirmar",r.titulo());assertEquals(3,r.datos().size());
        assertTrue(r.datos().stream().allMatch(d->d.valor().endsWith("Se envía producto · Guía: 12345678901")));
        verify(rest,never()).buscarPorSpv("12345678901");
        q(r.opciones().get(0).valor());verify(write).guardarLote(argThat(xs->xs.size()==3&&xs.stream().allMatch(fila->"12345678901".equals(fila.guiaNueva())&&"Se envía producto".equals(fila.observacion()))),eq(2L),eq("Garantía"),eq(7L));
    }
}
