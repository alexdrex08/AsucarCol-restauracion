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
    final AzoeService azoe=new AzoeService(marcaciones,datos,restauraciones,clientes,alertas,null,null);
    final AzoeService.Conversacion chat=new AzoeService.Conversacion();
    private AzoeService.Respuesta preguntar(String q){return azoe.consultar(chat,q,mes,null,hoy);}
    private RestauracionResumenDTO resumen(long id,String spv){
        return RestauracionResumenDTO.builder().id(id).numeroSpv(spv).nombreCliente("Juancho Pérez").estadoActual("Tienda").build();
    }
    private RestauracionDetalleDTO detalle(long id,String spv){
        return RestauracionDetalleDTO.builder().id(id).numeroSpv(spv).estadoActual("Tienda")
            .cliente(RestauracionDetalleDTO.ClienteInfo.builder().id(1L).nombre("Juancho Pérez").build())
            .fechaLlegadaTienda(hoy.atTime(9,30)).fechaCreacion(hoy.atTime(8,0)).usuarioRegistra("Ana Prueba")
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
        assertTrue(preguntar("¿Cuántas restauraciones tiene?").mensaje().contains("1 restauración"));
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

    @Test void identidadYRecuentoPersonalPaginado(){
        chat.identificar(7L,"Ana Prueba");
        assertEquals("1.0.2",chat.vista().version());
        assertTrue(chat.vista().bienvenida().titulo().contains("Ana Prueba"));
        when(restauraciones.estadosAzoe()).thenReturn(List.of(new AzoeRecuento.Estado(3L,"Tienda")));
        var f=new AzoeRecuento.Filtro(7L,null,null,hoy,hoy,null);
        var fila=new AzoeRecuento.Fila(5L,"539400002808","Cliente Prueba",hoy.atTime(8,0));
        when(restauraciones.consultarAzoe(f,0)).thenReturn(new AzoeRecuento.Pagina(9,true,List.of(fila)));
        when(restauraciones.consultarAzoe(f,1)).thenReturn(new AzoeRecuento.Pagina(9,false,List.of(fila)));
        var cuenta=preguntar("¿Cuántas restauraciones he subido hoy?");
        assertTrue(cuenta.mensaje().contains("9 restauraciones"));assertTrue(cuenta.sugerencias().contains("Ver lista"));
        assertTrue(preguntar("Ver lista").datos().stream().anyMatch(d->d.etiqueta().equals("SPV 539400002808")));
        assertTrue(preguntar("Página siguiente").mensaje().contains("Página 2"));
        verify(restauraciones).consultarAzoe(f,1);
        var mesActual=new AzoeRecuento.Filtro(7L,null,null,mes.atDay(1),mes.atEndOfMonth(),null);
        when(restauraciones.consultarAzoe(mesActual,0)).thenReturn(new AzoeRecuento.Pagina(12,false,List.of()));
        assertTrue(preguntar("¿Y este mes?").mensaje().contains("12 restauraciones"));
    }
    @Test void estadoActualYCalendario(){
        var estados=List.of(new AzoeRecuento.Estado(3L,"Tienda"),new AzoeRecuento.Estado(5L,"Devuelto Taller"));
        when(restauraciones.estadosAzoe()).thenReturn(estados);
        var filtro=new AzoeRecuento.Filtro(null,3L,"Tienda",null,null,null);
        when(restauraciones.consultarAzoe(filtro,0)).thenReturn(new AzoeRecuento.Pagina(4,false,List.of()));
        assertTrue(preguntar("¿Cuántas están en tienda?").mensaje().contains("4 restauraciones"));
        var semana=AzoeRecuento.interpretar("Cuantas restauraciones esta semana",hoy,null,7L,estados,null,null).filtro();
        assertEquals(LocalDate.of(2026,11,29),semana.desde());assertEquals(LocalDate.of(2026,12,5),semana.hasta());
        var anio=AzoeRecuento.interpretar("Cuantas restauraciones el año pasado",hoy,null,7L,estados,null,null).filtro();
        assertEquals(LocalDate.of(2025,1,1),anio.desde());assertEquals(LocalDate.of(2025,12,31),anio.hasta());
        assertNotNull(AzoeRecuento.interpretar("cuantas restauraciones en estado inexistente",hoy,null,7L,estados,null,null).error());
    }
    @Test void spvAbreviadoAmbiguoYAutor(){
        when(restauraciones.buscarPorSufijoSpv("2808")).thenReturn(List.of(resumen(1,"539400002808"),resumen(2,"111100002808")));
        when(restauraciones.obtenerDetalle(2L)).thenReturn(detalle(2,"111100002808"));
        assertEquals(2,preguntar("¿Quién subió la restauración con SPV 2808?").opciones().size());
        assertEquals(2,preguntar("2808").opciones().size());
        assertTrue(preguntar("segunda").mensaje().contains("Ana Prueba"));
        assertTrue(preguntar("¿Quién la registró?").mensaje().contains("Ana Prueba"));
    }
    @Test void personalidadSinConsultarDatos(){
        assertTrue(preguntar("¿Eres una IA?").mensaje().contains("No, no lo soy"));
        verifyNoInteractions(restauraciones,clientes,datos);
    }

    @Test void agradecimientoMantieneTemaYNoConsultaDatos(){
        assertTrue(preguntar("¿Cuántos pesos son 2 A y 1 B?").mensaje().contains("57.000"));
        assertEquals(AzoePersonalidad.Tema.VENTAS,chat.tema());
        assertTrue(preguntar("Muchas gracias, Azoe").mensaje().contains("ventas"));
        assertTrue(preguntar("Adiós").mensaje().contains("ventas"));
        verifyNoInteractions(restauraciones,clientes,datos,marcaciones);
        chat.limpiar();assertEquals(AzoePersonalidad.Tema.GENERAL,chat.tema());
    }
    @Test void graciasConservaOpcionesYCancelarLasDescarta(){
        when(restauraciones.buscarPorSufijoSpv("2808")).thenReturn(List.of(resumen(1,"539400002808"),resumen(2,"111100002808")));
        assertEquals(2,preguntar("2808").opciones().size());
        var gracias=preguntar("Gracias");
        assertEquals(2,gracias.opciones().size());
        assertTrue(gracias.datos().isEmpty());
        assertTrue(gracias.mensaje().contains("restauraciones"));
        assertEquals(0,preguntar("Ya no").opciones().size());
        assertFalse(preguntar("No gracias").pedirFecha());
        verify(restauraciones,times(1)).buscarPorSufijoSpv("2808");
        verifyNoMoreInteractions(restauraciones);
    }
    @Test void gratitudNoConsumeConsultaCompuesta(){
        assertNull(AzoePersonalidad.detectar("Gracias, ¿cuánto vendí ayer?"));
        assertEquals(AzoePersonalidad.Social.AGRADECIMIENTO,AzoePersonalidad.detectar("¡Muchas gracias, Azoe!"));
        assertEquals(AzoePersonalidad.Social.CANCELACION,AzoePersonalidad.detectar("No, gracias"));
        assertEquals(AzoePersonalidad.Tema.ASESORES,AzoePersonalidad.marcacion("cuanto vendieron los asesores",AzoePersonalidad.Tema.GENERAL,false));
    }

    @Test void todasLasTematicasTienenPersonalidad(){
        for(var tema:AzoePersonalidad.Tema.values()){
            var r=AzoePersonalidad.responder(tema,AzoePersonalidad.Social.AGRADECIMIENTO,0,"Ana");
            var otro=AzoePersonalidad.responder(tema,AzoePersonalidad.Social.AGRADECIMIENTO,1,"Ana");
            assertNotEquals(r.mensaje(),otro.mensaje());
            assertFalse(r.mensaje().isBlank());
        }
        assertTrue(preguntar("¿Quién soy?").mensaje().contains("sesión"));
        assertEquals(AzoePersonalidad.Tema.SISTEMA,chat.tema());
        assertTrue(preguntar("Gracias").mensaje().contains("sistema"));
        verifyNoInteractions(restauraciones,clientes,datos,marcaciones);
    }
    @Test void graciasMantieneFechaPendienteYCancelarLaLimpia(){
        assertTrue(preguntar("Cuántas marcaciones necesito para el día").pedirFecha());
        assertEquals(AzoePersonalidad.Tema.MARCACIONES,chat.tema());
        assertTrue(preguntar("Gracias").pedirFecha());
        assertFalse(preguntar("Ya no").pedirFecha());
        assertFalse(preguntar("Gracias").pedirFecha());
        verifyNoInteractions(restauraciones,clientes,datos,marcaciones);
    }

    @Test void comprensionContextualRevisionDos(){
        assertEquals("y solo mis restauraciones",AzoeComprension.reformular("¿Y solo las mías?","recuento"));
        assertEquals("quien registro",AzoeComprension.reformular("¿Quién la hizo?","restauracion"));
        assertEquals("y solo b",AzoeComprension.reformular("Solo las de tipo B","marcacion"));
        assertEquals("y para el 110%",AzoeComprension.reformular("¿Y para el 110%?","marcacion"));
        assertEquals("y para el 110%",AzoeComprension.reformular("¿Y para 110 %?","marcacion"));
        assertEquals("y para el 110%",AzoeComprension.reformular("Al 110%","marcacion"));
        assertEquals("y para el 100%",AzoeComprension.reformular("¿Y para el 100%?","marcacion"));
        assertEquals("y para el 100%",AzoeComprension.reformular("100","marcacion"));
        assertEquals("¿Y para el 110%?",AzoeComprension.reformular("¿Y para el 110%?","restauracion"));
        assertEquals("¿Y para el 110% de esta semana?",AzoeComprension.reformular("¿Y para el 110% de esta semana?","marcacion"));
        assertEquals("539400002808",AzoeComprension.reformular("539400002808","restauracion"));
        assertEquals("Elimina la restauración",AzoeComprension.reformular("Elimina la restauración","restauracion"));
        assertTrue(preguntar("¿Qué sabes hacer?").mensaje().contains("No soy IA"));
        assertTrue(preguntar("¿Qué significa el 110%?").mensaje().contains("10% adicional"));
        assertEquals("Tarifas vigentes",preguntar("¿Cuánto cuesta la marcación tipo A?").titulo());
        verifyNoInteractions(restauraciones,clientes,datos,marcaciones);
    }

    @Test void diasYResponsablesRestauracion(){
        when(restauraciones.buscarPorSpv("539400000002")).thenReturn(Optional.of(resumen(2,"539400000002")));
        var d=detalle(2,"539400000002");d.setFechaLlegadaTienda(hoy.minusDays(3).atTime(9,30));
        d.getHistorial().get(0).setUsuarioNombre("Ana Prueba");
        d.setUsuarioEntrega("Ana Entrega");
        when(restauraciones.obtenerDetalle(2L)).thenReturn(d);
        preguntar("539400000002");
        assertTrue(preguntar("¿Cuántos días lleva en tienda?").mensaje().contains("3 días calendario"));
        assertTrue(preguntar("¿Quién realizó el último cambio de estado?").mensaje().contains("Ana Prueba"));
        assertTrue(preguntar("¿Quién la entregó?").mensaje().contains("Ana Entrega"));
        assertTrue(preguntar("¿Quién la registró y cuándo llegó?").mensaje().contains("Su última llegada"));
    }
    @Test void metaDiariaRetieneObjetivoYTipo(){
        LocalDate inicio=LocalDate.of(2026,11,29);
        List<Dia> dias=new ArrayList<>();for(int i=0;i<7;i++)dias.add(new Dia(inicio.plusDays(i),null,null,null,null,null));
        var s=new Semana(inicio,inicio.plusDays(6),210000L,0,0,0L,null,null,null,dias);
        when(datos.resumen(mes)).thenReturn(new Resumen(List.of(s),210000,0,0,true,null,null,null,List.of()));
        preguntar("¿Cuántas marcaciones debo hacer hoy?");
        assertTrue(preguntar("¿Y para el 110%?").mensaje().contains("33.000"));
        var b=preguntar("Solo las de tipo B");
        assertTrue(b.datos().stream().anyMatch(x->x.etiqueta().equals("Solo B")));
        assertFalse(b.datos().stream().anyMatch(x->x.etiqueta().equals("Solo A")));
    }

    @Test void workspaceNoSeEnviaAMarcaciones(){
        assertEquals("Aurora Workspace",preguntar("Cuantas ventanas puedo tener abiertas al mismo tiempo").titulo());
        verifyNoInteractions(marcaciones,datos,restauraciones,clientes);
    }

    @Test void contextoUnificadoPreparaPeroNoEscribeSinToken(){
        var escrituras=mock(AzoeEscrituras.class);
        var operaciones=new AzoeOperaciones(restauraciones,escrituras);
        var svc=new AzoeService(marcaciones,datos,restauraciones,clientes,alertas,null,operaciones);
        String spv="539400000002";
        var estado=new AzoeEscrituras.Estado(2L,spv,"Validación",1L,false);
        when(restauraciones.buscarPorSpv(spv)).thenReturn(Optional.of(resumen(2,spv)));
        when(restauraciones.obtenerDetalle(2L)).thenReturn(detalle(2,spv));
        when(escrituras.estado(2L)).thenReturn(estado);
        when(restauraciones.estadosAzoe()).thenReturn(List.of(new AzoeRecuento.Estado(3L,"Tienda")));
        chat.identificar(7L,"Ana Prueba");chat.trato("Tivo");
        assertEquals("Restauración "+spv,svc.consultar(chat,"¿Cuál es su estado actual?",mes,null,hoy,spv,false).titulo());
        assertEquals("Operación no ejecutada",svc.consultar(chat,"cambia estado a tienda",mes,null,hoy,spv,true).titulo());
        verifyNoInteractions(escrituras);
        assertEquals("Operación no ejecutada",svc.consultar(chat,"cambia estado a tienda",mes,null,hoy,null,false).titulo());
        var paso=svc.consultar(chat,"cambia estado a tienda",mes,null,hoy,spv,false);
        assertEquals("Operación · datos pendientes",paso.titulo());
        var preview=svc.consultar(chat,"sin observación",mes,null,hoy,spv,false);
        assertEquals("Operación · confirmar",preview.titulo());assertTrue(preview.mensaje().contains("Tivo"));
        assertTrue(preview.datos().stream().anyMatch(d->d.etiqueta().equals("SPV")&&d.valor().equals(spv)));
        verify(escrituras,never()).guardarEstado(any(),anyLong(),anyString(),nullable(String.class),anyLong());
        String token=preview.opciones().get(0).valor();
        assertEquals(token,chat.vista().historial().get(chat.vista().historial().size()-1).respuesta().opciones().get(0).valor());
        var fin=svc.consultar(chat,token,mes,null,hoy,spv,false);
        assertEquals("Estado actualizado",fin.titulo());assertEquals(List.of(2L),fin.cambio().restauraciones());
        svc.consultar(chat,token,mes,null,hoy,spv,false);
        verify(escrituras,times(1)).guardarEstado(estado,3L,"Tienda",null,7L);
        assertTrue(chat.vista().historial().stream().flatMap(turno->turno.respuesta().opciones().stream()).noneMatch(o->o.valor().equals(token)));
        assertTrue(svc.consultar(chat,"Muchas gracias",mes,null,hoy,spv,false).mensaje().contains("Tivo"));
    }


    @Test void observacionContextualLiteralYConfirmacion(){
        var escrituras=mock(AzoeEscrituras.class);
        var svc=new AzoeService(marcaciones,datos,restauraciones,clientes,alertas,null,new AzoeOperaciones(restauraciones,escrituras));
        String spv="539400000002",nota="Cliente insatisfecho, aún así recibe producto. SPV 9999, todos los accesorios.";
        var estado=new AzoeEscrituras.Estado(2L,spv,"Validación",1L,false);
        when(restauraciones.buscarPorSpv(spv)).thenReturn(Optional.of(resumen(2,spv)));
        when(escrituras.estado(2L)).thenReturn(estado);
        when(restauraciones.estadosAzoe()).thenReturn(List.of(new AzoeRecuento.Estado(3L,"Tienda"),new AzoeRecuento.Estado(4L,"Entregado")));
        chat.identificar(7L,"Ana Prueba");
        assertEquals("Operación no ejecutada",svc.consultar(chat,"cambiar estado a entregado con observación "+nota,mes,null,hoy,spv,true).titulo());
        assertEquals("Operación no ejecutada",svc.consultar(chat,"cambiar estado a entregado con observación "+nota,mes,null,hoy,null,false).titulo());
        verifyNoInteractions(escrituras);
        var preview=svc.consultar(chat,"cambiar estado a entregado con observación "+nota,mes,null,hoy,spv,false);
        assertEquals("Operación · confirmar",preview.titulo());
        assertEquals(nota,preview.datos().stream().filter(d->d.etiqueta().equals("Observación")).findFirst().orElseThrow().valor());
        assertEquals(spv,preview.datos().stream().filter(d->d.etiqueta().equals("SPV")).findFirst().orElseThrow().valor());
        verify(escrituras,never()).guardarEstado(any(),anyLong(),anyString(),nullable(String.class),anyLong());
        assertEquals("Estado actualizado",svc.consultar(chat,preview.opciones().get(0).valor(),mes,null,hoy,spv,false).titulo());
        verify(escrituras).guardarEstado(estado,4L,"Entregado",nota,7L);
        verify(escrituras,never()).guardarLote(anyList(),anyLong(),anyString(),anyLong());
        var sin=svc.consultar(chat,"Pásalo a tienda sin observación",mes,null,hoy,spv,false);
        assertEquals("Operación · confirmar",sin.titulo());assertTrue(sin.datos().stream().anyMatch(d->d.etiqueta().equals("Observación")&&d.valor().equals("Sin observación")));
        svc.consultar(chat,"cancelar operación",mes,null,hoy,spv,false);
        verify(escrituras,never()).guardarEstado(eq(estado),eq(3L),eq("Tienda"),nullable(String.class),eq(7L));
        var largo=svc.consultar(chat,"cambia estado a tienda con observación "+"x".repeat(251),mes,null,hoy,spv,false);
        assertEquals("Operación · datos pendientes",largo.titulo());
        assertTrue(largo.mensaje().contains("250"));
    }

    @Test void hotfixCompuestoPsvYEleccionAmbiguaConConfirmacion(){
        var escrituras=mock(AzoeEscrituras.class);
        var svc=new AzoeService(marcaciones,datos,restauraciones,clientes,alertas,null,new AzoeOperaciones(restauraciones,escrituras));
        String spv="539400000002",nota="Cliente recibe correctamente. Ref. SPV 9999.";
        var estado=new AzoeEscrituras.Estado(2L,spv,"Validación",1L,false);
        when(restauraciones.buscarPorSpv(spv)).thenReturn(Optional.of(resumen(2,spv)));
        when(escrituras.estado(2L)).thenReturn(estado);
        when(restauraciones.estadosAzoe()).thenReturn(List.of(new AzoeRecuento.Estado(3L,"Tienda")));
        chat.identificar(7L,"Prueba");
        var r=svc.consultar(chat,"ubica el psv "+spv+" y cambia el estado a tienda con observación "+nota,mes,null,hoy,null,true);
        assertEquals("Operación · confirmar",r.titulo());
        assertEquals(nota,r.datos().stream().filter(d->d.etiqueta().equals("Observación")).findFirst().orElseThrow().valor());
        verify(escrituras,never()).guardarEstado(any(),anyLong(),anyString(),nullable(String.class),anyLong());
        svc.consultar(chat,"cancelar",mes,null,hoy);
        r=svc.consultar(chat,"ubica "+spv+" y cambia el estado a tienda sin observación",mes,null,hoy);
        assertEquals("¿Qué identificador es?",r.titulo());
        assertTrue(r.sugerencias().contains("SPV"));
        r=svc.consultar(chat,"SPV",mes,null,hoy,null,true);
        assertEquals("Operación · confirmar",r.titulo());
        assertTrue(r.datos().stream().anyMatch(d->d.etiqueta().equals("Observación")&&d.valor().equals("Sin observación")));
        verify(escrituras,never()).guardarEstado(any(),anyLong(),anyString(),nullable(String.class),anyLong());
        String token=r.opciones().get(0).valor();
        assertEquals("Estado actualizado",svc.consultar(chat,token,mes,null,hoy).titulo());
        verify(escrituras,times(1)).guardarEstado(estado,3L,"Tienda",null,7L);
        svc.consultar(chat,token,mes,null,hoy);
        verify(escrituras,times(1)).guardarEstado(estado,3L,"Tienda",null,7L);
    }

    @Test void hotfixRetomaSpvConfirmadoTrasInstruccionNoComprendida(){
        var escrituras=mock(AzoeEscrituras.class);
        var svc=new AzoeService(marcaciones,datos,restauraciones,clientes,alertas,null,new AzoeOperaciones(restauraciones,escrituras));
        String spv="539400000002";
        when(restauraciones.buscarPorSpv(spv)).thenReturn(Optional.of(resumen(2,spv)));
        when(restauraciones.obtenerDetalle(2L)).thenReturn(detalle(2,spv));
        when(escrituras.estado(2L)).thenReturn(new AzoeEscrituras.Estado(2L,spv,"Validación",1L,false));
        when(restauraciones.estadosAzoe()).thenReturn(List.of(new AzoeRecuento.Estado(3L,"Tienda")));
        chat.identificar(7L,"Prueba");
        assertEquals("Restauración "+spv,svc.consultar(chat,"ubica SPV "+spv+" y accion desconocida",mes,null,hoy).titulo());
        assertEquals("Aclaremos la instrucción",svc.consultar(chat,"cambia su xxyy a tienda",mes,null,hoy,spv,false).titulo());
        assertEquals("Operación · confirmar",svc.consultar(chat,"cambia su stdo a tienda sin observación",mes,null,hoy,spv,false).titulo());
        verify(escrituras,never()).guardarEstado(any(),anyLong(),anyString(),nullable(String.class),anyLong());
    }

    @Test void nombreNaturalYBloqueoDeReferencia(){
        var cl=ClienteResponseDTO.builder().id(1L).nombreCliente("Héctor Prueba").identificacion("123456").build();
        when(clientes.listar()).thenReturn(List.of(cl));
        when(clientes.obtenerDetalles(1L)).thenReturn(ClienteDetalleResponseDTO.builder().id(1L).nombreCliente("Héctor Prueba").telefonos(List.of()).correos(List.of()).build());
        var r=preguntar("Ubica a Héctor");assertEquals("¿Es un nombre de cliente?",r.titulo());verifyNoInteractions(clientes);
        assertTrue(preguntar("Buscar este nombre").titulo().contains("Cliente"));
        assertTrue(preguntar("Ubica cliente Héctor").titulo().contains("Cliente"));
        assertEquals("Operación no ejecutada",azoe.consultar(chat,"cambia su estado a tienda",mes,null,hoy,"539400000002",false).titulo());
    }
    @Test void anotacionContextualYCompuestaConConfirmacion(){
        var escrituras=mock(AzoeEscrituras.class);
        var svc=new AzoeService(marcaciones,datos,restauraciones,clientes,alertas,null,new AzoeOperaciones(restauraciones,escrituras));
        String spv="539400000002",nota="Cliente llama, referencia SPV 9999 y guía 000123.";
        var e=new AzoeEscrituras.Estado(2L,spv,"Tienda",2L,false);
        when(restauraciones.buscarPorSpv(spv)).thenReturn(Optional.of(resumen(2,spv)));
        when(escrituras.estado(2L)).thenReturn(e);
        chat.identificar(7L,"Prueba");
        assertEquals("Operación no ejecutada",svc.consultar(chat,"anota "+nota,mes,null,hoy,spv,true).titulo());
        var r=svc.consultar(chat,"anota "+nota,mes,null,hoy,spv,false);assertEquals("Operación · confirmar",r.titulo());
        assertTrue(r.datos().stream().anyMatch(d->d.etiqueta().equals("Anotación")&&d.valor().equals(nota)));
        verify(escrituras,never()).guardarAnotacion(any(),anyString(),anyLong());
        String token=r.opciones().get(0).valor();assertEquals("Anotación registrada",svc.consultar(chat,token,mes,null,hoy).titulo());
        svc.consultar(chat,token,mes,null,hoy);verify(escrituras,times(1)).guardarAnotacion(e,nota,7L);
        r=svc.consultar(chat,"ubica SPV "+spv+" y agrega una anotación "+nota,mes,null,hoy);
        assertEquals("Operación · confirmar",r.titulo());svc.consultar(chat,"cancelar operación",mes,null,hoy);
        verify(escrituras,times(1)).guardarAnotacion(e,nota,7L);
        verify(escrituras,never()).guardarEstado(any(),anyLong(),anyString(),nullable(String.class),anyLong());verify(escrituras,never()).guardarLote(anyList(),anyLong(),anyString(),anyLong());
    }
}
