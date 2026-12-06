package com.sena.meciccolombia.mediccolombia.service;

import java.math.BigDecimal;
import java.text.NumberFormat;
import java.util.Locale;
import org.springframework.stereotype.Component;

@Component("marcacionFormato")
public class MarcacionFormato {
    public String cop(Number valor) {
        if (valor == null) return "—";
        BigDecimal n = new BigDecimal(valor.toString());
        NumberFormat f = NumberFormat.getNumberInstance(Locale.forLanguageTag("es-CO"));
        f.setMinimumFractionDigits(n.stripTrailingZeros().scale() > 0 ? 2 : 0);
        f.setMaximumFractionDigits(2);
        return (n.signum() < 0 ? "−$ " : "$ ") + f.format(n.abs());
    }
    public String entero(Number valor) {
        if (valor == null) return "—";
        return NumberFormat.getIntegerInstance(Locale.forLanguageTag("es-CO")).format(valor);
    }
    public String decimal(Number valor) {
        if (valor == null) return "—";
        NumberFormat f=NumberFormat.getNumberInstance(Locale.forLanguageTag("es-CO"));
        f.setMaximumFractionDigits(2);
        return f.format(valor);
    }
    public String porcentaje(Number valor) {
        return valor == null ? "—" : decimal(valor)+"%";
    }
    public static long leerCop(String texto) {
        if (texto == null) throw new IllegalArgumentException("Introduce un presupuesto.");
        String valor = texto.trim();
        if (valor.startsWith("$")) valor=valor.substring(1).trim();
        if (!valor.matches("[0-9]+|[0-9]{1,3}(\\.[0-9]{3})+"))
            throw new IllegalArgumentException("Introduce pesos enteros, por ejemplo 1.500.000.");
        try {return Long.parseLong(valor.replace(".",""));}
        catch(NumberFormatException e){throw new IllegalArgumentException("Presupuesto fuera de rango.");}
    }
}
