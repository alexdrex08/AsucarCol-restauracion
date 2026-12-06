package com.sena.meciccolombia.mediccolombia;

import com.sena.meciccolombia.mediccolombia.service.MarcacionCalculos;
import org.junit.jupiter.api.Test;
import java.time.*;
import java.math.BigDecimal;
import static org.junit.jupiter.api.Assertions.*;

class MarcacionCalculosTest {
    @Test void semanasComerciales() {
        var septiembre=MarcacionCalculos.semanas(YearMonth.of(2026,9));
        assertEquals(5,septiembre.size());
        assertEquals(LocalDate.of(2026,8,30),septiembre.get(0));
        assertEquals(LocalDate.of(2026,9,27),septiembre.get(4));
        assertEquals(LocalDate.of(2026,10,4),MarcacionCalculos.semanas(YearMonth.of(2026,10)).get(0));
        assertEquals(YearMonth.of(2026,12),MarcacionCalculos.periodo(LocalDate.of(2026,11,29)));
        assertEquals(4,MarcacionCalculos.semanas(YearMonth.of(2026,11)).size());
    }
    @Test void calculos() {
        assertEquals(new BigDecimal("50.00"),MarcacionCalculos.cumplimiento(50000,100000));
        assertNull(MarcacionCalculos.cumplimiento(0,0));
        assertEquals(new BigDecimal("14285.71"),MarcacionCalculos.dividir(100000,7));
        assertEquals(4,MarcacionCalculos.unidadesFaltantes(50000,100000,15000));
        assertEquals(0,MarcacionCalculos.unidadesFaltantes(120000,100000,15000));
    }
}
