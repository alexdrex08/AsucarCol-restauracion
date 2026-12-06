package com.sena.meciccolombia.mediccolombia;

import java.time.*;
import java.util.*;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import com.sena.meciccolombia.mediccolombia.service.*;
import com.sena.meciccolombia.mediccolombia.service.MarcacionService.*;
import com.sena.meciccolombia.mediccolombia.web.dto.response.*;

class AzoeServiceTest {
    final LocalDate hoy=LocalDate.of(2026,12,2);
    final YearMonth mes=YearMonth.of(2026,12);
    final MarcacionAsistente marcaciones=mock(MarcacionAsistente.class);
    final MarcacionService datos=mock(MarcacionService.class);
    final IRestauracionService restauraciones=mock(IRestauracionService.class);
    final ClienteService clientes=mock(ClienteService.class);
    final IAlertaRestauracionService alertas=mock(IAlertaRestauracionService.class);
    final AzoeService azoe=new AzoeService(marcaciones,datos,restauraciones,clientes,alertas);
    final AzoeService.Conversacion chat=new AzoeService.Conversacion();
    private AzoeService.Respuesta preguntar(String q){return azoe.consultar(chat,q,mes,null,hoy);}
    private RestauracionResumenDTO resumen(long id,String spv){
        return RestauracionResumenDTO.builder().id(id).numeroSpv(spv).nombreCliente("Juancho Pérez").estadoActual("Tienda").build();
    }
    private RestauracionDetalleDTO detalle(long id,String spv){
        return RestauracionDetalleDTO.builder().id(id).numeroSpv(spv).estadoActual("Tienda")
            .cliente(RestauracionDetalleDTO.ClienteInfo.builder().id(1L).nombre("Juancho Pérez").build())
            .fechaLlegadaTienda(hoy.atTime(9,30))
            .historial(List.of(HistorialResponseDTO.builder().id(1L).estadoAnterior("Garantía").estadoNuevo("Tienda").fecha(hoy.atTime(9,30)).build(),
                HistorialResponseDTO.builder().id(2L).estadoAnterior("Tienda").estadoNuevo("Tienda").fecha(hoy.atTime(11,0)).build())).build();
    }
    @Test void fechaNaturalYOrdinal(){
        assertEquals(hoy,AzoeLenguaje.tiempo("este día",hoy,null).fecha());
        assertEquals(LocalDate.of(2026,12,5),AzoeLenguaje.tiempo("el 5 de diciembre de 2026",hoy,null).fecha());
        assertEquals(LocalDate.of(2026,12,5),AzoeLenguaje.tiempo("5/12/2026",hoy,null).fecha());
        assertNotNull(AzoeLenguaje.tiempo("31/02/2026",hoy,null).error());
        assertEquals(2,AzoeLenguaje.opcion("la segunda"));
        assertEquals(2,AzoeLenguaje.opcion("opción 2"));
    }
    @Test void desambiguarYRetenerConsulta(){
        when(restauraciones.listar()).thenReturn(List.of(resumen(1,"539400000001"),resumen(2,"539400000002")));
        when(restauraciones.obtenerDetalle(2L)).thenReturn(detalle(2,"539400000002"));
        var inicial=preguntar("¿Cuándo llegó a tienda la restauración de Juancho Perez?");
        assertEquals(2,inicial.opciones().size());
        var llegada=preguntar("segunda");
        assertTrue(llegada.mensaje().contains("09:30"));
        var cambio=preguntar("¿Cuál fue el último cambio de estado?");
        assertTrue(cambio.mensaje().contains("Garantía a Tienda"));
        assertFalse(cambio.mensaje().contains("11:00"));
        assertEquals(3,chat.vista().historial().size());
        chat.limpiar();assertTrue(chat.vista().historial().isEmpty());
    }
    @Test void spvSoloYConsultaDeCliente(){
        when(restauraciones.buscarPorSpv("539400000002")).thenReturn(Optional.of(resumen(2,"539400000002")));
        when(restauraciones.obtenerDetalle(2L)).thenReturn(detalle(2,"539400000002"));
        assertTrue(preguntar("539400000002").mensaje().contains("Qué deseas saber"));
        var cliente=ClienteResponseDTO.builder().id(1L).nombreCliente("Juancho Pérez").identificacion("123456").build();
        when(clientes.listar()).thenReturn(List.of(cliente));
        when(clientes.obtenerDetalles(1L)).thenReturn(ClienteDetalleResponseDTO.builder().id(1L).nombreCliente("Juancho Pérez").telefonos(List.of()).correos(List.of()).build());
        when(restauraciones.listarPorCliente(1L)).thenReturn(List.of(resumen(2,"539400000002")));
        var r=preguntar("Juancho Perez");assertTrue(r.titulo().contains("Cliente"));
        assertTrue(preguntar("¿Cuántas restauraciones tiene?").mensaje().contains("1 restauraciones"));
    }
    @Test void metaDeHoyYFechaSeleccionada(){
        LocalDate inicio=LocalDate.of(2026,11,29);
        List<Dia> dias=new ArrayList<>();for(int i=0;i<7;i++)dias.add(new Dia(inicio.plusDays(i),null,null,null,null,null));
        var s=new Semana(inicio,inicio.plusDays(6),210000L,0,0,0L,null,null,null,dias);
        when(datos.resumen(mes)).thenReturn(new Resumen(List.of(s),210000,0,0,true,null,null,null,List.of()));
        var r=preguntar("¿Cuántas marcaciones debo hacer este día para cumplir?");
        assertEquals("Meta diaria",r.titulo());assertTrue(r.mensaje().contains("30.000"));assertTrue(r.mensaje().contains("2 marcaciones A"));
        assertTrue(preguntar("¿Cuántas marcaciones necesito para el día?").pedirFecha());
        var fecha=azoe.consultar(chat,"Consultar fecha",mes,LocalDate.of(2026,12,4),hoy);
        assertTrue(fecha.mensaje().contains("4 de diciembre"));
    }
    @Test void conversionYNoModifica(){
        assertTrue(preguntar("¿Cuántos pesos son 2 A y 1 B?").mensaje().contains("57.000"));
        assertEquals("Solo consultas",preguntar("Elimina la restauración").titulo());
        verifyNoInteractions(restauraciones,clientes,datos);
    }
}
