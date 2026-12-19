package com.sena.meciccolombia.mediccolombia.web.layout;

import com.sena.meciccolombia.mediccolombia.layout.*;
import com.sena.meciccolombia.mediccolombia.security.MyUserDetails;
import jakarta.servlet.http.*;
import jakarta.servlet.ServletException;
import java.util.*;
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
            java.util.function.Function<Long,?> work){
        if(auth==null||!auth.isAuthenticated()||!(auth.getPrincipal() instanceof MyUserDetails actor)
            ||!actor.isEnabled()||actor.getId()==null||actor.getRol()==null)return reject(403);
        HttpSession session=req.getSession(false);
        if(!scope(session,actor,scope))return reject(403);
        if(req.getQueryString()!=null)return reject(400);
        try {
            Object result=work.apply(actor.getId());
            if(!scope(session,actor,scope))return reject(403);
            if(result instanceof byte[] jpeg)return ResponseEntity.ok().cacheControl(CacheControl.noStore()).contentType(MediaType.IMAGE_JPEG)
                .header("X-Content-Type-Options","nosniff").body(jpeg);
            return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(result);
        }catch(NotFound e){return reject(404);}
        catch(Invalid e){return reject(400);}
        catch(Conflict e){return reject(409);}
        catch(TooLarge e){return reject(413);}
        catch(RuntimeException e){return reject(503);}
    }
    private static final class TooLarge extends RuntimeException {}
    private static final class NotFound extends RuntimeException {}
    private record PhotoUpload(byte[] layout,Map<String,byte[]> photos){}
    private static PhotoUpload photoUpload(HttpServletRequest req){
        if(req.getContentLengthLong()>AuroraPhotoCodec.MAX_BATCH+MAX_BYTES+1024*1024)throw new TooLarge();
        try {
            var parts=req.getParts();
            if(parts.size()<2||parts.size()>17)throw new Invalid();
            byte[] layout=null;Map<String,byte[]> photos=new HashMap<>();long total=0;
            for(Part part:parts){
                String name=part.getName();
                boolean json="layout".equals(name);
                if(json?(layout!=null||part.getSubmittedFileName()!=null):(!photoId(name)||photos.containsKey(name)||part.getSubmittedFileName()==null))throw new Invalid();
                int bound=json?MAX_BYTES:AuroraPhotoCodec.MAX_INPUT;
                if(part.getSize()>bound)throw new TooLarge();
                byte[] data;
                try(var input=part.getInputStream()){data=input.readNBytes(bound+1);}
                if(data.length==0||data.length>bound)throw new TooLarge();
                if(json)layout=data;
                else{total+=data.length;if(total>AuroraPhotoCodec.MAX_BATCH)throw new TooLarge();photos.put(name,data);}
            }
            if(layout==null||photos.isEmpty())throw new Invalid();
            return new PhotoUpload(layout,photos);
        }catch(IOException|ServletException e){throw new Invalid();}
    }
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
    @PostMapping(value="/home-workspace/photos",consumes=MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<Object> savePhotos(Authentication auth,HttpServletRequest req,
        @RequestHeader(value="X-Aurora-Scope",required=false)String scope){
        return handle(auth,req,scope,owner->{var upload=photoUpload(req);return service.saveWithPhotos(owner,upload.layout(),upload.photos());});
    }
    @GetMapping("/home-workspace/photos/{instanceId}")
    public ResponseEntity<Object> photo(@PathVariable String instanceId,Authentication auth,HttpServletRequest req,
        @RequestHeader(value="X-Aurora-Scope",required=false)String scope){
        return handle(auth,req,scope,owner->service.readPhoto(owner,instanceId).orElseThrow(NotFound::new));
    }
    @PostMapping(value="/reset",consumes=MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<Object> reset(Authentication auth,HttpServletRequest req,@RequestHeader(value="X-Aurora-Scope",required=false)String scope){
        return handle(auth,req,scope,owner->service.resetAll(owner,body(req)));
    }
}
