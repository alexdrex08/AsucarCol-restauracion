package com.sena.meciccolombia.mediccolombia.web.controller.view;

import java.time.*;
import java.io.IOException;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.*;
import org.springframework.web.server.ResponseStatusException;
import lombok.RequiredArgsConstructor;
import com.sena.meciccolombia.mediccolombia.service.*;

@Controller
@RequestMapping("/marcaciones/exportar")
@RequiredArgsConstructor
public class MarcacionExportacionController {
    private final MarcacionExportacionService servicio;
    @GetMapping
    public ResponseEntity<byte[]> exportar(@RequestParam String tipo,@RequestParam String formato,
        @RequestParam(required=false) LocalDate fecha,@RequestParam(required=false) String mes,
        @RequestParam(required=false) Integer anio,@RequestParam(required=false) LocalDate desde,
        @RequestParam(required=false) LocalDate hasta)throws IOException {
        try {
            String mime=switch(formato){
                case "xlsx"->"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
                case "pdf"->"application/pdf";
                case "csv"->"text/csv;charset=UTF-8";
                default->throw new IllegalArgumentException("Formato no válido.");
            };
            var rango=MarcacionReporte.rango(tipo,fecha,mes==null||mes.isBlank()?null:YearMonth.parse(mes),anio,desde,hasta);
            var doc=servicio.obtener(rango);
            byte[] archivo=MarcacionExportador.exportar(doc,formato);
            String nombre="marcaciones-"+doc.tienda()+"-"+rango.desde()+"_"+rango.hasta()+"."+formato;
            return ResponseEntity.ok().contentType(MediaType.parseMediaType(mime))
                .header(HttpHeaders.CONTENT_DISPOSITION,ContentDisposition.attachment().filename(nombre).build().toString())
                .cacheControl(CacheControl.noStore()).header("X-Content-Type-Options","nosniff").body(archivo);
        }catch(IllegalArgumentException|DateTimeException ex){throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Revisa el periodo y el formato de exportación.",ex);}
    }
}
