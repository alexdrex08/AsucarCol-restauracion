package com.sena.meciccolombia.mediccolombia.web.controller.view;
import java.io.IOException;
import java.time.LocalDate;
import java.util.*;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.*;
import org.springframework.web.server.ResponseStatusException;
import lombok.RequiredArgsConstructor;
import com.sena.meciccolombia.mediccolombia.service.*;
@Controller @RequestMapping("/exportaciones") @RequiredArgsConstructor
public class ImpresionController {
    private final ImpresionService impresion;
    private final IEstadoRestauracionService estados;
    @GetMapping
    public String vista(@RequestParam(defaultValue="restauraciones") String modulo,Model model){
        try{model.addAttribute("columnas",ImpresionService.columnas(modulo));}
        catch(IllegalArgumentException e){throw new ResponseStatusException(HttpStatus.BAD_REQUEST);}
        model.addAttribute("modulo",modulo);model.addAttribute("estados",estados.listar());return "reportes/imprimible";
    }
    @GetMapping("/xlsx")
    @ResponseBody
    public ResponseEntity<byte[]> xlsx(@RequestParam String modulo,@RequestParam List<String> columnas,
        @RequestParam(required=false) Long estado,@RequestParam(defaultValue="false") boolean fisico,
        @RequestParam(required=false) String spv,@RequestParam(required=false) @org.springframework.format.annotation.DateTimeFormat(iso=org.springframework.format.annotation.DateTimeFormat.ISO.DATE) LocalDate desde,
        @RequestParam(required=false) @org.springframework.format.annotation.DateTimeFormat(iso=org.springframework.format.annotation.DateTimeFormat.ISO.DATE) LocalDate hasta)throws IOException{
        try{
            byte[] bytes=impresion.generar(modulo,columnas,estado,fisico,spv,desde,hasta);
            return ResponseEntity.ok().cacheControl(CacheControl.noStore()).header("X-Content-Type-Options","nosniff").header(HttpHeaders.CONTENT_DISPOSITION,"attachment; filename=\"asuras-"+modulo+".xlsx\"").contentType(MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")).body(bytes);
        }catch(IllegalArgumentException e){throw new ResponseStatusException(HttpStatus.BAD_REQUEST,e.getMessage());}
    }
}