package com.sena.meciccolombia.mediccolombia.web.controller.view;

import com.sena.meciccolombia.mediccolombia.service.*;
import com.sena.meciccolombia.mediccolombia.service.MarcacionIntenciones.Contexto;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.*;
import org.springframework.web.server.ResponseStatusException;
import java.time.*;
import lombok.RequiredArgsConstructor;

@Controller @RequiredArgsConstructor
@RequestMapping("/marcaciones/asistente")
public class MarcacionAsistenteController {
    private final MarcacionAsistente asistente;
    public record Pregunta(String pregunta,String periodo,Contexto contexto){}
    @PostMapping
    @ResponseBody
    public ResponseEntity<MarcacionAsistente.Respuesta> consultar(@RequestBody Pregunta solicitud){
        try{
            YearMonth mes=YearMonth.parse(solicitud.periodo());
            if(mes.getYear()<2000||mes.getYear()>2100)throw new IllegalArgumentException("Periodo fuera de rango.");
            Contexto previo=solicitud.contexto();
            if(previo!=null&&(previo.referencia()==null||previo.alcance()==null||previo.intencion()==null||(previo.objetivo()!=100&&previo.objetivo()!=110)))previo=null;
            return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(asistente.consultar(solicitud.pregunta(),mes,LocalDate.now(ZoneId.of("America/Bogota")),previo));
        }catch(IllegalArgumentException|DateTimeException ex){throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Revisa la pregunta o el periodo.",ex);}
    }
}
