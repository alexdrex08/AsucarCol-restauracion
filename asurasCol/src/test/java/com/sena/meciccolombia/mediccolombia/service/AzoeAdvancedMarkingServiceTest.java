package com.sena.meciccolombia.mediccolombia.service;
import java.time.*;
import java.util.*;
import org.junit.jupiter.api.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
class AzoeAdvancedMarkingServiceTest {
    final LocalDate hoy=LocalDate.of(2026,12,24);
    final MarcacionService data=mock(MarcacionService.class);
    final IRestauracionService rest=mock(IRestauracionService.class);
    final AzoeEscrituras writes=mock(AzoeEscrituras.class);
    final AzoeService service=new AzoeService(null,data,rest,null,null,null,new AzoeOperaciones(rest,writes));
    final AzoeService.Conversacion chat=new AzoeService.Conversacion();
    @BeforeEach void setup(){
        chat.identificar(7L,"Prueba");
        when(data.lecturaAzoe(any())).thenAnswer(i->{
            AzoeMarkingRead.Prepared p=i.getArgument(0);
            return new AzoeMarkingRead.Report("0012",summary(p,p.first()),p.second()==null?null:summary(p,p.second()));
        });
    }
    AzoeMarkingRead.Summary summary(AzoeMarkingRead.Prepared p,AzoeMarkingRead.Window w){
        var rows=List.of(new AzoeMarkingRead.Day(hoy.minusDays(1),2,1,10000,20000),new AzoeMarkingRead.Day(hoy,0,3,15000,30000));
        return AzoeMarkingRead.summarize(p.request().query(),w,rows.stream().filter(d->w.actual()!=null&&w.actual().contains(d.date())).toList(),List.of());
    }
    AzoeService.Respuesta ask(String q){return service.consultar(chat,q,YearMonth.from(hoy),null,hoy);}
    String value(AzoeService.Respuesta r,String label){return r.datos().stream().filter(d->d.etiqueta().equals(label)).findFirst().orElseThrow().valor();}
    @Test void metricAndFilterFollowupsKeepRange(){
        var a=ask("Cuántas marcaciones tipo A desde ayer hasta hoy");
        assertEquals("Consulta comercial",a.titulo());assertEquals("2",value(a,"Marcaciones"));assertEquals("0012",value(a,"Tienda activa"));
        assertEquals("4",value(ask("Y solo tipo B"),"Marcaciones"));
        assertEquals(new MarcacionFormato().cop(110000),value(ask("Y ventas"),"Ventas registradas"));
        assertEquals("Desglose comercial",ask("Y por día").titulo());
        verify(data,times(4)).lecturaAzoe(any());verifyNoInteractions(writes);
    }
    @Test void budgetWithoutTargetsCannotInventAmounts(){
        var r=ask("Cumplimiento del presupuesto este mes comercial");
        assertEquals("Cumplimiento comercial",r.titulo());assertTrue(value(r,"Presupuesto completo").contains("Incompleto"));assertEquals("No calculable",value(r,"Cumplimiento del presupuesto completo"));
        verifyNoInteractions(writes);
    }
    @Test void invalidScopeAndSessionDoNotRead(){
        assertEquals("Aclaremos la consulta",ask("Ventas de todas las tiendas desde ayer hasta hoy").titulo());
        var anon=new AzoeService.Conversacion();
        assertEquals("Aclaremos la consulta",service.consultar(anon,"Ventas desde ayer hasta hoy",YearMonth.from(hoy),null,hoy).titulo());
        verifyNoInteractions(data,writes);
    }
    @Test void commercialQueryBlocksEarlierSpv(){
        ask("Ventas desde ayer hasta hoy");
        var answer=service.consultar(chat,"Cambia su estado a Garantía",YearMonth.from(hoy),null,hoy,"5394000000001",false);
        assertEquals("Operación no ejecutada",answer.titulo());verifyNoInteractions(writes);
    }
}
