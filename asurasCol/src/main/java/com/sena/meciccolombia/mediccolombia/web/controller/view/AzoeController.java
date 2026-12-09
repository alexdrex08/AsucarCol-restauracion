package com.sena.meciccolombia.mediccolombia.web.controller.view;

import java.time.*;
import jakarta.servlet.http.HttpSession;
import org.springframework.http.*;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import lombok.RequiredArgsConstructor;
import com.sena.meciccolombia.mediccolombia.service.*;

@RestController @RequiredArgsConstructor
@RequestMapping("/azoe")
public class AzoeController {
    private final AzoeService servicio;
    private final ConfiguracionUsuarioService preferencias;
    private static final String DIFERIR=AzoeController.class.getName()+".tratoDiferido";
    public record Trato(boolean elegido,boolean diferido,String nombre){}
    public record ElegirTrato(String modo,String alias){}
    private static final String KEY=AzoeController.class.getName()+".conversation";
    public record Pregunta(String pregunta,String periodo,String fecha,String spvActivo,boolean contextoBloqueado){
        public Pregunta(String pregunta,String periodo,String fecha){this(pregunta,periodo,fecha,null,false);}
    }
    public record Sesion(AzoeService.Vista conversacion,String csrf,String csrfHeader,Trato trato){}
    private com.sena.meciccolombia.mediccolombia.security.MyUserDetails usuario(Authentication auth){
        if(auth==null||!(auth.getPrincipal() instanceof com.sena.meciccolombia.mediccolombia.security.MyUserDetails u))throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        return u;
    }
    private Trato trato(HttpSession session,Authentication auth){
        var u=usuario(auth);String p=preferencias.obtenerPreferenciaUsuario(u.getId(),AzoeTrato.CLAVE,"");
        return new Trato(AzoeTrato.elegido(p),u.getId().equals(session.getAttribute(DIFERIR)),AzoeTrato.nombre(p,u.getNombre()));
    }
    private AzoeService.Conversacion conversacion(HttpSession session,Authentication auth){
        synchronized(session){
            Object c=session.getAttribute(KEY);
            if(!(auth.getPrincipal() instanceof com.sena.meciccolombia.mediccolombia.security.MyUserDetails usuario))throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
            if(c instanceof AzoeService.Conversacion actual && auth.getName().equals(session.getAttribute(KEY+".owner"))){actual.identificar(usuario.getId(),usuario.getNombre());actual.trato(trato(session,auth).nombre());return actual;}
            var nueva=new AzoeService.Conversacion();nueva.identificar(usuario.getId(),usuario.getNombre());nueva.trato(trato(session,auth).nombre());session.setAttribute(KEY,nueva);session.setAttribute(KEY+".owner",auth.getName());return nueva;
        }
    }
    @GetMapping
    public ResponseEntity<Sesion> iniciar(HttpSession session,CsrfToken csrf,Authentication auth){
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(new Sesion(conversacion(session,auth).vista(),csrf.getToken(),csrf.getHeaderName(),trato(session,auth)));
    }
    @PostMapping
    public ResponseEntity<AzoeService.Respuesta> consultar(@RequestBody Pregunta q,HttpSession session,Authentication auth){
        try{
            LocalDate hoy=LocalDate.now(ZoneId.of("America/Bogota"));
            YearMonth mes=q.periodo()==null||q.periodo().isBlank()?MarcacionCalculos.periodo(hoy):YearMonth.parse(q.periodo());
            if(mes.getYear()<2000||mes.getYear()>2100)throw new IllegalArgumentException();
            LocalDate fecha=q.fecha()==null||q.fecha().isBlank()?null:LocalDate.parse(q.fecha());
            return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(servicio.consultar(conversacion(session,auth),q.pregunta(),mes,fecha,hoy,q.spvActivo(),q.contextoBloqueado()));
        }catch(IllegalArgumentException|DateTimeException ex){throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Revisa la pregunta o la fecha.");}
    }
    @PostMapping("/trato")
    public ResponseEntity<Trato> elegirTrato(@RequestBody ElegirTrato q,HttpSession session,Authentication auth){
        var u=usuario(auth);
        synchronized(session){
            if(q==null||q.modo()==null)throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
            try{
                switch(q.modo()){
                    case "system" -> {preferencias.guardarPreferenciaUsuario(u.getId(),AzoeTrato.CLAVE,AzoeTrato.SISTEMA);session.removeAttribute(DIFERIR);}
                    case "alias" -> {preferencias.guardarPreferenciaUsuario(u.getId(),AzoeTrato.CLAVE,AzoeTrato.guardarAlias(q.alias()));session.removeAttribute(DIFERIR);}
                    case "later" -> session.setAttribute(DIFERIR,u.getId());
                    default -> throw new IllegalArgumentException();
                }
            }catch(IllegalArgumentException e){throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Nombre o preferencia no válida.");}
            Trato t=trato(session,auth);
            conversacion(session,auth).trato(t.nombre());
            return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(t);
        }
    }
    @PostMapping("/limpiar")
    public ResponseEntity<AzoeService.Vista> limpiar(HttpSession session,Authentication auth){
        var c=conversacion(session,auth);c.limpiar();return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(c.vista());
    }
}
