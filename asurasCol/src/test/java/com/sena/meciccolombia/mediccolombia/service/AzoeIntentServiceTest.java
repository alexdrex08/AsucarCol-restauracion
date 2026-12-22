package com.sena.meciccolombia.mediccolombia.service;

import java.time.*;
import java.util.*;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import com.sena.meciccolombia.mediccolombia.web.dto.response.*;

class AzoeIntentServiceTest {
    private final IRestauracionService rest=mock(IRestauracionService.class);
    private final ClienteService clients=mock(ClienteService.class);
    private final IAlertaRestauracionService alerts=mock(IAlertaRestauracionService.class);
    private final AzoeService svc=new AzoeService(null,null,rest,clients,alerts,null,null);
    private final AzoeService.Conversacion chat=new AzoeService.Conversacion();
    private final LocalDate hoy=LocalDate.of(2026,12,21);
    private AzoeService.Respuesta ask(String q){return svc.consultar(chat,q,YearMonth.from(hoy),null,hoy);}
    private ClienteResponseDTO cliente(long id,String name,String doc){
        return ClienteResponseDTO.builder().id(id).nombreCliente(name).identificacion(doc).build();
    }
    private void detail(long id,String name){
        when(clients.obtenerDetalles(id)).thenReturn(ClienteDetalleResponseDTO.builder().id(id).nombreCliente(name).telefonos(List.of()).correos(List.of()).build());
        when(rest.listarPorCliente(id)).thenReturn(List.of());
    }
    @Test void partialNameShowsSeparateMaskedChoicesBeforeLoadingDetails(){
        when(clients.listar()).thenReturn(List.of(cliente(8,"Héctor Reyes","123456789"),cliente(9,"Hector Paz","987654321"),cliente(10,"Juan Reyes","999999999")));
        var r=ask("restauraciones hector");
        assertEquals(2,r.opciones().size());
        assertTrue(r.opciones().get(0).etiqueta().contains("Héctor Reyes"));
        assertTrue(r.opciones().get(1).etiqueta().contains("Hector Paz"));
        assertFalse(r.opciones().toString().contains("123456789"));
        assertFalse(r.opciones().toString().contains("987654321"));
        verify(clients,never()).obtenerDetalles(anyLong());
        verifyNoInteractions(rest);
        detail(9,"Hector Paz");
        var chosen=ask("segunda");
        assertTrue(chosen.enlaces().stream().anyMatch(e->e.ruta().equals("/clientes/9")));
        verify(rest).listarPorCliente(9L);
        verify(rest,never()).listarPorCliente(8L);
    }
    @Test void explicitMissingNameDoesNotReturnGlobalCountOrOldRecord(){
        when(clients.listar()).thenReturn(List.of(cliente(8,"Héctor Reyes","123456789")));
        detail(8,"Héctor Reyes");
        assertTrue(ask("cliente Héctor").titulo().contains("Cliente"));
        clearInvocations(rest,clients);
        assertEquals("Cliente no encontrado",ask("cuantas restauraciones de Inexistente").titulo());
        verify(clients,never()).obtenerDetalles(anyLong());
        verifyNoInteractions(rest);
    }
    @Test void promptedNameAndZeroCount(){
        when(clients.listar()).thenReturn(List.of(cliente(8,"Héctor Reyes","123456789")));
        detail(8,"Héctor Reyes");
        assertEquals("Clientes",ask("Buscar cliente por nombre").titulo());
        assertTrue(ask("Héc").titulo().contains("Cliente"));
        assertTrue(ask("cuantas restauraciones de Hector Reyes").mensaje().contains("0 restauraciones vinculadas"));
        verify(rest,never()).listar();
    }
    @Test void countFollowupKeepsSelectedCustomerWithoutAnotherSearch(){
        when(clients.listar()).thenReturn(List.of(cliente(8,"Héctor Reyes","123456789"),cliente(9,"Tiene","987654321")));
        detail(8,"Héctor Reyes");
        when(rest.listarPorCliente(8L)).thenReturn(List.of(RestauracionResumenDTO.builder().id(14L).numeroSpv("539400000014").build()));
        assertTrue(ask("cliente Héctor").titulo().contains("Cliente"));
        clearInvocations(clients,rest);
        assertTrue(ask("¿Cuántas restauraciones tiene?").mensaje().contains("1 restauración"));
        assertTrue(ask("¿Y cuántas tiene?").mensaje().contains("1 restauración"));
        verify(clients,never()).listar();
        verify(clients,never()).obtenerDetalles(9L);
        verify(rest,times(2)).listarPorCliente(8L);
        verify(rest,never()).listar();
    }
    @Test void followupWithoutSelectionRequestsClientInsteadOfCountingEverything(){
        assertEquals("Identifica el registro",ask("¿Cuántas restauraciones tiene?").titulo());
        verifyNoInteractions(clients,rest);
    }
    @Test void countFollowupWithAmbiguousClientPreservesChoices(){
        when(clients.listar()).thenReturn(List.of(cliente(8,"Héctor Reyes","123456789"),cliente(9,"Hector Paz","987654321")));
        assertEquals(2,ask("cliente Hector").opciones().size());
        assertEquals(2,ask("¿Cuántas restauraciones tiene?").opciones().size());
        verify(clients,never()).obtenerDetalles(anyLong());
        verifyNoInteractions(rest);
        detail(9,"Hector Paz");
        assertTrue(ask("segunda").mensaje().contains("0 restauraciones vinculadas"));
        verify(rest).listarPorCliente(9L);
        verify(rest,never()).listarPorCliente(8L);
    }
    @Test void malformedIdentifierDoesNotSearchEitherModule(){
        assertEquals("Identifica el registro",ask("SPV 2026-12-21").titulo());
        assertEquals("Identifica el registro",ask("PSV 12345").titulo());
        assertEquals("Identifica el registro",ask("¿Quién registró SPV 2026-12-21?").titulo());
        assertEquals("Identifica el registro",ask("documento 123").titulo());
        verifyNoInteractions(rest,clients);
    }
    @Test void explicitPsvAliasKeepsFourDigitSuffix(){
        when(rest.buscarPorSufijoSpv("0001")).thenReturn(List.of());
        assertEquals("SPV no encontrado",ask("PSV 0001").titulo());
        verify(rest).buscarPorSufijoSpv("0001");
        verifyNoInteractions(clients);
    }
    @Test void singleSurnameAsksBeforeSearchingAndShowsTypedOptions(){
        when(clients.listar()).thenReturn(List.of(cliente(8,"Ana Gómez","123456789"),cliente(9,"Juan Gomez","987654321")));
        var question=ask("Gómez");
        assertEquals("¿Es un nombre de cliente?",question.titulo());
        verifyNoInteractions(clients,rest);
        var result=ask(question.opciones().get(0).valor());
        assertEquals(2,result.opciones().size());
        assertEquals("cliente",result.opciones().get(0).tipo());
        verify(clients,never()).obtenerDetalles(anyLong());
        detail(9,"Juan Gomez");
        assertTrue(ask("segunda").enlaces().stream().anyMatch(e->e.ruta().equals("/clientes/9")));
    }
    @Test void cancellationAndExpiryDoNotSearch(){
        assertEquals("¿Es un nombre de cliente?",ask("ubica Héctor").titulo());
        assertEquals("Búsqueda cancelada",ask("Cancelar búsqueda").titulo());
        assertEquals("Identifica el registro",ask("Buscar este nombre").titulo());
        ask("Gómez");
        chat.vista(Instant.now().plusSeconds(301));
        assertEquals("Identifica el registro",ask("Buscar este nombre").titulo());
        verifyNoInteractions(clients,rest);
    }
    @Test void removedClientIsNotOpenedFromOldChoice(){
        when(clients.listar()).thenReturn(List.of(cliente(8,"Ana Gómez","123456789"),cliente(9,"Juan Gomez","987654321")));
        assertEquals(2,ask("cliente Gomez").opciones().size());
        when(clients.listar()).thenReturn(List.of(cliente(8,"Ana Gómez","123456789")));
        assertEquals("Identifica el registro",ask("segunda").titulo());
        verify(clients,never()).obtenerDetalles(anyLong());
        verifyNoInteractions(rest);
    }
    @Test void newNameBlocksStaleBrowserRecordAndIncompleteQueryDoesNotRead(){
        assertEquals("¿Es un nombre de cliente?",ask("Gómez").titulo());
        assertEquals("Operación no ejecutada",svc.consultar(chat,"cambia su estado a tienda",YearMonth.from(hoy),null,hoy,"539400000014",false).titulo());
        assertEquals("Aclaremos la consulta",ask("restauraciones de").titulo());
        verifyNoInteractions(clients,rest);
    }
    @Test void accountChangeDiscardsPendingName(){
        chat.identificar(1L,"Ana");
        ask("Gómez");
        chat.identificar(2L,"Juan");
        assertEquals("Identifica el registro",ask("Buscar este nombre").titulo());
        verifyNoInteractions(clients,rest);
    }
    @Test void locateWithPersonalPrepositionFindsPreviouslyConsultedCustomer(){
        when(clients.listar()).thenReturn(List.of(cliente(8,"Ana Gómez","123456789"),cliente(9,"Ana Paz","987654321")));
        detail(8,"Ana Gómez");
        assertEquals("Cliente: Ana Gómez",ask("cliente Ana Gómez").titulo());
        clearInvocations(clients,rest);
        var clarification=ask("ubica a Ana Gómez");
        assertEquals("¿Es un nombre de cliente?",clarification.titulo());
        assertTrue(clarification.mensaje().contains("«ana gomez»"));
        verifyNoInteractions(clients,rest);
        assertEquals("Cliente: Ana Gómez",ask(clarification.opciones().get(0).valor()).titulo());
        verify(clients).obtenerDetalles(8L);
        verify(clients,never()).obtenerDetalles(9L);
    }
    @Test void locateAfterNamePromptStillClarifiesThenSearches(){
        when(clients.listar()).thenReturn(List.of(cliente(8,"Héctor Reyes","123456789"),cliente(9,"Héctor Paz","987654321")));
        assertEquals("Clientes",ask("Buscar cliente por nombre").titulo());
        var clarification=ask("Ubica a Héctor");
        assertEquals("¿Es un nombre de cliente?",clarification.titulo());
        verifyNoInteractions(clients,rest);
        assertEquals(2,ask("Buscar este nombre").opciones().size());
        verify(clients,never()).obtenerDetalles(anyLong());
    }
}
