package com.sena.meciccolombia.mediccolombia;

import com.sena.meciccolombia.mediccolombia.service.*;
import com.sena.meciccolombia.mediccolombia.service.MarcacionIntenciones.*;
import com.sena.meciccolombia.mediccolombia.service.MarcacionService.*;
import java.time.*;
import java.util.*;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class MarcacionAsistenteTest {
    private final LocalDate hoy=LocalDate.of(2026,12,2);
    private final YearMonth mes=YearMonth.of(2026,12);
    @Test void reconoceLenguajeCotidiano(){
        var q=MarcacionIntenciones.interpretar("¿Cuánto me falta para cumplir el respuesto del mes?",mes,hoy,null);
        assertEquals(Intencion.FALTANTE,q.intencion());assertEquals(Alcance.MES,q.alcance());
        var b=MarcacionIntenciones.interpretar("¿Y solo B?",mes,hoy,q.contexto());
        assertEquals(Intencion.FALTANTE,b.intencion());assertEquals("B",b.tipo());
        var s=MarcacionIntenciones.interpretar("¿Y para el 110%?",mes,hoy,q.contexto());
        assertEquals(Intencion.FALTANTE,s.intencion());assertEquals(110,s.objetivo());
        assertEquals(Intencion.RITMO,MarcacionIntenciones.interpretar("Cuántas marcaciones necesito por día",mes,hoy,null).intencion());
        assertEquals(Intencion.CUMPLIMIENTO,MarcacionIntenciones.interpretar("Como voy este mes",mes,hoy,null).intencion());
    }
    @Test void periodosYConversion(){
        var q=MarcacionIntenciones.interpretar("Cuanto me falta esta semana",mes,hoy,null);
        assertEquals(Alcance.SEMANA,q.alcance());assertEquals(hoy,q.referencia());
        var anterior=MarcacionIntenciones.interpretar("Cuanto vendi la semana pasada",mes,hoy,null);
        assertEquals(hoy.minusWeeks(1),anterior.referencia());
        var especifica=MarcacionIntenciones.interpretar("Presupuesto semana 2 de septiembre 2026",mes,hoy,null);
        assertEquals(LocalDate.of(2026,9,6),especifica.referencia());
        var convertir=MarcacionIntenciones.interpretar("A cuantas marcaciones equivalen $ 450.000",mes,hoy,null);
        assertEquals(Intencion.CONVERSION,convertir.intencion());assertEquals(450000L,convertir.monto());
        assertEquals(450000L,MarcacionIntenciones.interpretar("Y solo B",mes,hoy,convertir.contexto()).monto());
        assertNotNull(MarcacionIntenciones.interpretar("Cuanto vendi este año",mes,hoy,null).aviso());
        assertNotNull(MarcacionIntenciones.interpretar("Presupuesto semana 9",mes,hoy,null).aviso());
        assertEquals(Intencion.DESCONOCIDA,MarcacionIntenciones.interpretar("Cual es la capital de Colombia",mes,hoy,q.contexto()).intencion());
    }
    @Test void respuestaRealYPresupuestoAusente(){
        var dao=mock(MarcacionService.class);
        var inicio=LocalDate.of(2026,11,29);
        var dias=new ArrayList<Dia>();
        for(int i=0;i<7;i++)dias.add(new Dia(inicio.plusDays(i),i==0?2:null,i==0?1:null,i==0?57000L:null,null,null));
        var s=new Semana(inicio,inicio.plusDays(6),210000L,57000,3,null,null,null,null,dias);
        when(dao.resumen(mes)).thenReturn(new Resumen(List.of(s),210000,57000,3,true,null,null,null,List.of()));
        var asistente=new MarcacionAsistente(dao);
        var r=asistente.consultar("Cuanto me falta esta semana",mes,hoy,null);
        assertTrue(r.mensaje().contains("153.000"));assertTrue(r.mensaje().contains("5 de diciembre de 2026"));
        assertTrue(r.datos().stream().anyMatch(d->d.etiqueta().equals("Solo tipo A")&&d.valor().startsWith("11 servicios")));
        assertTrue(r.datos().stream().anyMatch(d->d.etiqueta().equals("Días comerciales disponibles")&&d.valor().equals("4")));
        var sin=new Semana(inicio,inicio.plusDays(6),null,57000,3,null,null,null,null,dias);
        when(dao.resumen(mes)).thenReturn(new Resumen(List.of(sin),0,57000,3,false,null,null,null,List.of()));
        assertEquals("Presupuesto pendiente",asistente.consultar("Cuanto me falta esta semana",mes,hoy,null).titulo());
        assertEquals("Ventas",asistente.consultar("Cuanto vendi ayer",mes,hoy,null).titulo());
    }
}
