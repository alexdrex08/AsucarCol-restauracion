package com.sena.meciccolombia.mediccolombia.web.controller.view;

import java.time.*;
import jakarta.servlet.http.HttpSession;
import org.springframework.http.*;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import lombok.RequiredArgsConstructor;
import com.sena.meciccolombia.mediccolombia.service.*;

@RestController @RequiredArgsConstructor
@RequestMapping("/azoe")
public class AzoeController {
    private final AzoeService servicio;
    private static final String KEY=AzoeController.class.getName()+".conversation";
    public record Pregunta(String pregunta,String periodo,String fecha){}
    public record Sesion(AzoeService.Vista conversacion,String csrf,String csrfHeader){}
    private AzoeService.Conversacion conversacion(HttpSession session){
        synchronized(session){
            Object c=session.getAttribute(KEY);
            if(c instanceof AzoeService.Conversacion actual)return actual;
            var nueva=new AzoeService.Conversacion();session.setAttribute(KEY,nueva);return nueva;
        }
    }
    @GetMapping
    public ResponseEntity<Sesion> iniciar(HttpSession session,CsrfToken csrf){
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(new Sesion(conversacion(session).vista(),csrf.getToken(),csrf.getHeaderName()));
    }
    @PostMapping
    public ResponseEntity<AzoeService.Respuesta> consultar(@RequestBody Pregunta q,HttpSession session){
        try{
            LocalDate hoy=LocalDate.now(ZoneId.of("America/Bogota"));
            YearMonth mes=q.periodo()==null||q.periodo().isBlank()?MarcacionCalculos.periodo(hoy):YearMonth.parse(q.periodo());
            if(mes.getYear()<2000||mes.getYear()>2100)throw new IllegalArgumentException();
            LocalDate fecha=q.fecha()==null||q.fecha().isBlank()?null:LocalDate.parse(q.fecha());
            return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(servicio.consultar(conversacion(session),q.pregunta(),mes,fecha,hoy));
        }catch(IllegalArgumentException|DateTimeException ex){throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Revisa la pregunta o la fecha.");}
    }
    @PostMapping("/limpiar")
    public ResponseEntity<AzoeService.Vista> limpiar(HttpSession session){
        var c=conversacion(session);c.limpiar();return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(c.vista());
    }
}
