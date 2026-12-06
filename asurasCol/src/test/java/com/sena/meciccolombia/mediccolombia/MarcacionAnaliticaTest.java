package com.sena.meciccolombia.mediccolombia;

import com.sena.meciccolombia.mediccolombia.service.*;
import com.sena.meciccolombia.mediccolombia.service.MarcacionService.*;
import java.time.*;
import java.util.*;
import java.math.BigDecimal;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class MarcacionAnaliticaTest {
    private final LocalDate inicio=LocalDate.of(2026,11,29);
    private Resumen resumen(Long presupuesto) {
        List<Dia> dias=new ArrayList<>();
        for(int i=0;i<7;i++) dias.add(new Dia(inicio.plusDays(i),i==0?2:null,i==0?1:null,
            i==0?57000L:null,null,null));
        var s=new Semana(inicio,inicio.plusDays(6),presupuesto,57000,3,null,null,null,null,dias);
        return new Resumen(List.of(s),presupuesto==null?0:presupuesto,57000,3,presupuesto!=null,null,null,null,
            List.of(new Asesor("A1",3,2,new BigDecimal("150.00")),new Asesor("A2",1,0,null)));
    }
    @Test void objetivoYProyeccion() {
        var x=MarcacionAnalitica.calcular(resumen(210000L),inicio.plusDays(2));
        assertEquals(1,x.diasRegistrados());
        assertEquals(2,x.diasSinRegistro());
        assertEquals(4,x.diasRestantes());
        assertEquals(5,x.diasDisponibles());
        assertEquals(5,x.semanas().get(0).diasDisponibles());
        assertEquals(0,new BigDecimal("30600").compareTo(x.meta100().requeridoDiario()));
        assertEquals(0,new BigDecimal("7").compareTo(x.semanas().get(0).metaSemanalPorAsesor()));
        assertEquals(2,x.totalA()); assertEquals(1,x.totalB());
        assertEquals(0,new BigDecimal("285000").compareTo(x.proyeccion()));
        assertEquals(153000,x.meta100().faltante());
        assertEquals(11,x.meta100().equivalentesA());
        assertEquals(6,x.meta100().equivalentesB());
        assertEquals(231000,x.meta110().presupuesto());
        assertEquals(0,new BigDecimal("75").compareTo(x.asesores().get(0).participacion()));
        assertEquals(0,new BigDecimal("21.43").compareTo(x.cumplimientoUnidades()));
    }
    @Test void sinPresupuestoYPeriodoCerrado() {
        assertNull(MarcacionAnalitica.calcular(resumen(null),inicio).meta100());
        var x=MarcacionAnalitica.calcular(resumen(210000L),inicio.plusDays(7));
        assertEquals(0,x.diasRestantes()); assertNull(x.meta100().requeridoDiario());
        assertEquals(0,new BigDecimal("57000").compareTo(x.proyeccion()));
    }
    @Test void futuroNoProyectaSinDatos() {
        var x=MarcacionAnalitica.calcular(resumen(210000L),inicio.minusDays(1));
        assertNull(x.proyeccion());assertNull(x.promedioDiario());assertEquals(0,x.totalA());
        assertEquals(7,x.diasRestantes());
    }
    @Test void formatoPesos() {
        var f=new MarcacionFormato();
        assertEquals("$ 1.500.000",f.cop(1500000));
        assertEquals("−$ 350.000",f.cop(-350000));
        assertEquals(1500000L,MarcacionFormato.leerCop("$ 1.500.000"));
        assertThrows(IllegalArgumentException.class,()->MarcacionFormato.leerCop("1.50"));
    }
}
