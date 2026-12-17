package com.sena.meciccolombia.mediccolombia.web.widgets;

import com.sena.meciccolombia.mediccolombia.security.MyUserDetails;
import com.sena.meciccolombia.mediccolombia.service.AuroraWidgetReadService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import org.springframework.http.CacheControl;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.time.*;
import java.util.List;

/** Explicit read capability, outside view advice. General security chain revalidates
 * the principal and enforces CSRF for POST, just as for global record search. */
@RestController
@ConditionalOnProperty(name="app.aurora.glass-beta", havingValue="true")
@RequestMapping("/api/aurora/widgets")
public class AuroraWidgetReadController {
    private final AuroraWidgetReadService service;
    public AuroraWidgetReadController(AuroraWidgetReadService service) { this.service=service; }
    private static ResponseEntity<Object> reject(int status) {
        return ResponseEntity.status(status).cacheControl(CacheControl.noStore()).build();
    }
    private static boolean matches(HttpSession session, MyUserDetails actor, String scope) {
        return scope!=null && !scope.isBlank() && scope.length()<=80
            && scope.equals(session.getAttribute("aurora.continuity.scope"))
            && (actor.getId()+":"+actor.getRol()).equals(session.getAttribute("aurora.continuity.scope.owner"));
    }
    @PostMapping("/read")
    public ResponseEntity<Object> read(@RequestParam("types") List<String> types, @RequestParam("scope") String scope,
            Authentication auth, HttpServletRequest request) {
        if(auth==null || !auth.isAuthenticated() || !(auth.getPrincipal() instanceof MyUserDetails actor)
            || !actor.isEnabled() || actor.getId()==null || actor.getRol()==null) return reject(403);
        HttpSession session=request.getSession(false);
        if(session==null) return reject(403);
        try {
            synchronized(session) {
                if(!matches(session,actor,scope)) return reject(403);
                if(!AuroraWidgetReadService.validTypes(types)
                    || request.getParameterMap().keySet().stream().anyMatch(k->!k.equals("types")&&!k.equals("scope")))
                    return reject(400);
                long now=System.currentTimeMillis();
                Object last=session.getAttribute("aurora.widgets.last");
                if(last instanceof Long time && now>=time && now-time<750) return reject(429);
                session.setAttribute("aurora.widgets.last",now);
            }
        } catch(IllegalStateException ex) { return reject(403); }
        AuroraWidgetReadService.Result result;
        try { result=service.read(types,LocalDate.now(ZoneId.of("America/Bogota"))); }
        catch(RuntimeException ex) { return reject(503); } // No exception contents or entity data.
        try {
            synchronized(session) {
                if(!matches(session,actor,scope)) return reject(403);
            }
            return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(result);
        } catch(IllegalStateException ex) { return reject(403); }
    }
}
