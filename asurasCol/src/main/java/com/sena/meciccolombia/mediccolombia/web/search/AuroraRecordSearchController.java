package com.sena.meciccolombia.mediccolombia.web.search;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import com.sena.meciccolombia.mediccolombia.security.MyUserDetails;
import com.sena.meciccolombia.mediccolombia.service.AuroraRecordSearchService;

/** Kept outside view ControllerAdvice to avoid consuming login announcements or reading unrelated preferences. */
@RestController
@RequestMapping("/api/aurora/search")
public class AuroraRecordSearchController {
    private final AuroraRecordSearchService service;
    public AuroraRecordSearchController(AuroraRecordSearchService service) { this.service = service; }
    private static ResponseEntity<Object> reject(int status) {
        return ResponseEntity.status(status).cacheControl(CacheControl.noStore()).build();
    }
    @PostMapping
    public ResponseEntity<Object> search(@RequestParam String kind, @RequestParam String query,
            @RequestParam String scope, Authentication authentication, HttpServletRequest request) {
        // Same authenticated application-principal access as the existing shared business views.
        // The SecurityFilterChain also enforces CSRF and SesionVigenteFilter.
        if (authentication == null || !authentication.isAuthenticated()
                || !(authentication.getPrincipal() instanceof MyUserDetails actor)
                || !actor.isEnabled() || actor.getId() == null) return reject(403);
        var session = request.getSession(false);
        if (session == null) return reject(403);
        if (!AuroraRecordSearchService.valid(kind,query.strip())) return reject(400);
        try {
            synchronized (session) {
                if (!scope.equals(session.getAttribute("aurora.continuity.scope"))
                    || !(actor.getId()+":"+actor.getRol()).equals(session.getAttribute("aurora.continuity.scope.owner"))) return reject(403);
                long now=System.currentTimeMillis();
                Object last=session.getAttribute("aurora.search.last");
                if (last instanceof Long time && now>=time && now-time<500) return reject(429);
                session.setAttribute("aurora.search.last",now);
            }
            var result=service.search(kind,query);
            synchronized(session) {
                if (!scope.equals(session.getAttribute("aurora.continuity.scope"))
                    || !(actor.getId()+":"+actor.getRol()).equals(session.getAttribute("aurora.continuity.scope.owner"))) return reject(403);
            }
            return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(result);
        } catch (IllegalStateException e) { return reject(403); }
    }
}
