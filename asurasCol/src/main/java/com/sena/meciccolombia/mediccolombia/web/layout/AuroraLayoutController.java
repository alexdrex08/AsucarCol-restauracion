package com.sena.meciccolombia.mediccolombia.web.layout;

import com.sena.meciccolombia.mediccolombia.layout.*;
import com.sena.meciccolombia.mediccolombia.security.MyUserDetails;
import jakarta.servlet.http.*;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.*;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.io.IOException;
import static com.sena.meciccolombia.mediccolombia.layout.AuroraLayoutContract.*;

@RestController
@ConditionalOnProperty(name="app.aurora.glass-beta",havingValue="true")
@RequestMapping("/api/aurora/layouts")
public class AuroraLayoutController {
    private final AuroraLayoutService service;
    public AuroraLayoutController(AuroraLayoutService service){this.service=service;}
    private static ResponseEntity<Object> reject(int status){return ResponseEntity.status(status).cacheControl(CacheControl.noStore()).build();}
    private static boolean scope(HttpSession session,MyUserDetails actor,String scope) {
        try {return session!=null&&scope!=null&&!scope.isBlank()&&scope.length()<=80
            &&scope.equals(session.getAttribute("aurora.continuity.scope"))
            &&(actor.getId()+":"+actor.getRol()).equals(session.getAttribute("aurora.continuity.scope.owner"));}
        catch(IllegalStateException ex){return false;}
    }
    private ResponseEntity<Object> handle(Authentication auth,HttpServletRequest req,String scope,
            java.util.function.Function<Long,Snapshot> work){
        if(auth==null||!auth.isAuthenticated()||!(auth.getPrincipal() instanceof MyUserDetails actor)
            ||!actor.isEnabled()||actor.getId()==null||actor.getRol()==null)return reject(403);
        HttpSession session=req.getSession(false);
        if(!scope(session,actor,scope))return reject(403);
        if(req.getQueryString()!=null)return reject(400);
        try {
            Snapshot result=work.apply(actor.getId());
            if(!scope(session,actor,scope))return reject(403);
            return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(result);
        }catch(Invalid e){return reject(400);}
        catch(Conflict e){return reject(409);}
        catch(TooLarge e){return reject(413);}
        catch(RuntimeException e){return reject(503);}
    }
    private static final class TooLarge extends RuntimeException {}
    private static byte[] body(HttpServletRequest req){
        if(req.getContentLengthLong()>MAX_BYTES)throw new TooLarge();
        try {
            byte[] raw=req.getInputStream().readNBytes(MAX_BYTES+1);
            if(raw.length>MAX_BYTES)throw new TooLarge();
            return raw;
        }catch(IOException e){throw new Invalid();}
    }
    @GetMapping
    public ResponseEntity<Object> read(Authentication auth,HttpServletRequest req,@RequestHeader(value="X-Aurora-Scope",required=false)String scope){
        return handle(auth,req,scope,service::read);
    }
    @PutMapping(value="/{surfaceId}",consumes=MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<Object> save(@PathVariable String surfaceId,Authentication auth,HttpServletRequest req,
        @RequestHeader(value="X-Aurora-Scope",required=false)String scope){
        return handle(auth,req,scope,owner->service.save(owner,surfaceId,body(req)));
    }
    @PostMapping(value="/reset",consumes=MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<Object> reset(Authentication auth,HttpServletRequest req,@RequestHeader(value="X-Aurora-Scope",required=false)String scope){
        return handle(auth,req,scope,owner->service.resetAll(owner,body(req)));
    }
}
