package com.sena.meciccolombia.mediccolombia.web.controller.view;

import java.util.List;
import org.springframework.http.*;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import lombok.RequiredArgsConstructor;
import com.sena.meciccolombia.mediccolombia.security.MyUserDetails;
import com.sena.meciccolombia.mediccolombia.service.IRestauracionService;

/** Read-only lookup for Workspace. No conversation or business mutation. */
@RestController @RequiredArgsConstructor
@RequestMapping("/azoe/workspace")
public class AzoeWorkspaceController {
    private final IRestauracionService restauraciones;
    public record Coincidencia(Long id,String spv,String estado){}
    public record Busqueda(List<Coincidencia> coincidencias,boolean demasiadas){}
    @GetMapping("/spv")
    public ResponseEntity<Busqueda> buscar(@RequestParam String codigo,Authentication auth){
        if(auth==null||!auth.isAuthenticated()||!(auth.getPrincipal() instanceof MyUserDetails))
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        if(codigo==null||!codigo.matches("[0-9]{4}|[0-9]{10,13}"))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Indica el SPV completo o sus últimas cuatro cifras.");
        var hits=codigo.length()==4?restauraciones.buscarPorSufijoSpv(codigo):restauraciones.buscarPorSpv(codigo).stream().toList();
        // Only expose the minimum needed to disambiguate; never auto-select a truncated set.
        if(hits.size()>20)return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(new Busqueda(List.of(),true));
        var rows=hits.stream().map(x->new Coincidencia(x.getId(),x.getNumeroSpv(),x.getEstadoActual())).toList();
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(new Busqueda(rows,false));
    }
}
