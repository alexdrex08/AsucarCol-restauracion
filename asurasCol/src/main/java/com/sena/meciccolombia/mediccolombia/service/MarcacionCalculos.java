package com.sena.meciccolombia.mediccolombia.service;

import java.time.*;
import java.time.temporal.TemporalAdjusters;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.List;

public final class MarcacionCalculos {
    public static final long TARIFA_A = 15000L, TARIFA_B = 27000L;
    private MarcacionCalculos() {}
    public static LocalDate inicioSemana(LocalDate fecha) {
        return fecha.with(TemporalAdjusters.previousOrSame(DayOfWeek.SUNDAY));
    }
    // Mes comercial = mes del martes de la semana (inferido del Excel).
    public static YearMonth periodo(LocalDate fecha) {
        return YearMonth.from(inicioSemana(fecha).plusDays(2));
    }
    public static List<LocalDate> semanas(YearMonth mes) {
        List<LocalDate> resultado = new ArrayList<>();
        LocalDate martes = mes.atDay(1).with(TemporalAdjusters.nextOrSame(DayOfWeek.TUESDAY));
        while (YearMonth.from(martes).equals(mes)) {
            resultado.add(martes.minusDays(2));
            martes = martes.plusWeeks(1);
        }
        return List.copyOf(resultado);
    }
    public static BigDecimal dividir(long valor,long divisor) {
        return divisor == 0 ? null : BigDecimal.valueOf(valor).divide(BigDecimal.valueOf(divisor),2,RoundingMode.HALF_UP);
    }
    public static BigDecimal cumplimiento(long venta,long presupuesto) {
        return presupuesto == 0 ? null : BigDecimal.valueOf(venta).multiply(BigDecimal.valueOf(100))
            .divide(BigDecimal.valueOf(presupuesto),2,RoundingMode.HALF_UP);
    }
    public static long faltante(long venta,long presupuesto) { return Math.max(0,presupuesto-venta); }
    public static long unidadesFaltantes(long venta,long presupuesto,long tarifa) {
        long faltante = faltante(venta,presupuesto);
        return faltante / tarifa + (faltante % tarifa == 0 ? 0 : 1);
    }
}
