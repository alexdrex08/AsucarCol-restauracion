package com.sena.meciccolombia.mediccolombia.service;

import java.time.*;
import java.util.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import lombok.RequiredArgsConstructor;

@Service @RequiredArgsConstructor
public class MarcacionExportacionService {
    private final MarcacionService marcaciones;
    @Transactional(readOnly=true)
    public MarcacionReporte.Documento obtener(MarcacionReporte.Rango rango) {
        var inicio=MarcacionCalculos.periodo(rango.desde());
        var fin=MarcacionCalculos.periodo(rango.hasta());
        var meses=new ArrayList<MarcacionService.Resumen>();
        for(var mes=inicio;!mes.isAfter(fin);mes=mes.plusMonths(1)){
            if(mes.getYear()<2000||mes.getYear()>2100)throw new IllegalArgumentException("Periodo fuera de rango.");
            meses.add(marcaciones.resumen(mes));
        }
        return MarcacionReporte.construir(marcaciones.tienda(),rango,LocalDate.now(ZoneId.of("America/Bogota")),
            meses,marcaciones.asesoresRango(rango.desde(),rango.hasta()));
    }
}
