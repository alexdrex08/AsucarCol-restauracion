package com.sena.meciccolombia.mediccolombia.web.controller.view;

import com.sena.meciccolombia.mediccolombia.security.MyUserDetails;
import com.sena.meciccolombia.mediccolombia.service.MarcacionCalculos;
import com.sena.meciccolombia.mediccolombia.service.MarcacionAnalitica;
import com.sena.meciccolombia.mediccolombia.service.MarcacionFormato;
import com.sena.meciccolombia.mediccolombia.service.MarcacionService;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.OptimisticLockingFailureException;
import lombok.RequiredArgsConstructor;
import java.time.*;

@Controller
@RequestMapping("/marcaciones")
@RequiredArgsConstructor
public class MarcacionViewController {
    private final MarcacionService servicio;
    private MyUserDetails usuario(Authentication auth) { return (MyUserDetails)auth.getPrincipal(); }
    @GetMapping
    public String ver(@RequestParam(required=false) String periodo,@RequestParam(required=false) Integer semana,Model model,Authentication auth) {
        LocalDate hoy=LocalDate.now(ZoneId.of("America/Bogota"));
        YearMonth mes;
        try { mes=periodo==null||periodo.isBlank()?MarcacionCalculos.periodo(hoy):YearMonth.parse(periodo);
            if(mes.getYear()<2000||mes.getYear()>2100) throw new IllegalArgumentException();
        } catch(RuntimeException ex) { throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Periodo inválido"); }
        model.addAttribute("vistaActiva","marcaciones");
        model.addAttribute("esAdmin","ADMIN".equals(usuario(auth).getRol()));
        model.addAttribute("periodo",mes.toString());
        model.addAttribute("hoy",hoy);
        try { model.addAttribute("tienda",servicio.tienda()); var resumen=servicio.resumen(mes); model.addAttribute("resumen",resumen); var informe=MarcacionAnalitica.calcular(resumen,hoy); model.addAttribute("analitica",informe); int numero=1; for(int i=0;i<informe.semanas().size();i++){if(!hoy.isBefore(informe.semanas().get(i).inicio())&&!hoy.isAfter(informe.semanas().get(i).fin()))numero=i+1;} if(semana!=null&&semana>=1&&semana<=informe.semanas().size())numero=semana; model.addAttribute("semanaVisible",informe.semanas().get(numero-1));model.addAttribute("semanaNumero",numero); }
        catch(IllegalArgumentException ex) {model.addAttribute("error",ex.getMessage());}
        return "marcaciones/index";
    }
    private String guardar(LocalDate fecha,RedirectAttributes flash,Runnable operacion) {
        try { operacion.run(); flash.addFlashAttribute("mensaje","Registro guardado correctamente."); }
        catch(IllegalArgumentException ex) { flash.addFlashAttribute("error",ex.getMessage()); }
        catch(DataIntegrityViolationException|OptimisticLockingFailureException ex) {
            flash.addFlashAttribute("error","No se guardó. Recarga la página y vuelve a intentar.");
        }
        flash.addAttribute("periodo",MarcacionCalculos.periodo(fecha).toString());
        return "redirect:/marcaciones";
    }
    @GetMapping("/confirmacion")
    @ResponseBody
    public MarcacionService.Confirmacion confirmacion(@RequestParam String tipo,@RequestParam LocalDate fecha,
        @RequestParam(defaultValue="") String codigo,Authentication auth) {
        if("presupuesto".equals(tipo) && !"ADMIN".equals(usuario(auth).getRol()))
            throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        try { return servicio.confirmacion(tipo,fecha,codigo); }
        catch(IllegalArgumentException ex) { throw new ResponseStatusException(HttpStatus.BAD_REQUEST,ex.getMessage()); }
    }
    @PostMapping("/dia")
    public String dia(@RequestParam LocalDate fecha,@RequestParam int cantidadA,@RequestParam int cantidadB,
                      @RequestParam(required=false) Long idConfirmado,@RequestParam(required=false) Long versionConfirmada,
                      Authentication auth,RedirectAttributes flash) {
        return guardar(fecha,flash,()->servicio.guardarDia(fecha,cantidadA,cantidadB,usuario(auth).getId(),idConfirmado,versionConfirmada));
    }
    @PostMapping("/presupuesto")
    public String presupuesto(@RequestParam LocalDate inicio,@RequestParam String valor,@RequestParam(required=false) Long idConfirmado,
        @RequestParam(required=false) Long versionConfirmada,@RequestParam(defaultValue="false") boolean confirmado,Authentication auth,RedirectAttributes flash) {
        if(!"ADMIN".equals(usuario(auth).getRol())) throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        return guardar(inicio,flash,()->servicio.guardarPresupuesto(inicio,MarcacionFormato.leerCop(valor),usuario(auth).getId(),idConfirmado,versionConfirmada,confirmado));
    }
    @PostMapping("/asesor")
    public String asesor(@RequestParam LocalDate fecha,@RequestParam String codigo,@RequestParam int marcaciones,
                         @RequestParam int facturas,@RequestParam(required=false) Long idConfirmado,
                         @RequestParam(required=false) Long versionConfirmada,Authentication auth,RedirectAttributes flash) {
        return guardar(fecha,flash,()->servicio.guardarAsesor(fecha,codigo,marcaciones,facturas,usuario(auth).getId(),idConfirmado,versionConfirmada));
    }
}
