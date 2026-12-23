package com.sena.meciccolombia.mediccolombia.service;

import java.time.*;
import java.util.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.security.core.context.SecurityContextHolder;
import com.sena.meciccolombia.mediccolombia.security.MyUserDetails;
import com.sena.meciccolombia.mediccolombia.dao.*;
import com.sena.meciccolombia.mediccolombia.web.dto.request.CambiarEstadoRequestDTO;

@Service @RequiredArgsConstructor
public class AzoeEscrituras {
    private final IRestauracionService restauraciones;
    private final RestauracionDAO rest;
    private final HistorialRestauracionDAO historial;
    private final MarcacionDiariaDAO dias;
    private final MarcacionService marcaciones;
    public record Venta(String tienda,LocalDate fecha,Long id,Long version,int a,int b,long tarifaA,long tarifaB){}
    public record Estado(Long id,String spv,String anterior,Long evento,boolean fin){}
    private void autenticar(Long id){
        var a=SecurityContextHolder.getContext().getAuthentication();
        if(a==null||!a.isAuthenticated()||!(a.getPrincipal() instanceof MyUserDetails u)||!Objects.equals(u.getId(),id))
            throw new IllegalStateException("Sesión no válida.");
    }
    @Transactional(readOnly=true)
    public Venta venta(LocalDate fecha){
        String tienda=marcaciones.tienda();
        return dias.findByTiendaAndFecha(tienda,fecha).map(d->new Venta(tienda,fecha,d.getId(),d.getVersion(),d.getCantidadA(),d.getCantidadB(),d.getTarifaA(),d.getTarifaB()))
            .orElse(new Venta(tienda,fecha,null,null,0,0,MarcacionCalculos.TARIFA_A,MarcacionCalculos.TARIFA_B));
    }
    @Transactional(readOnly=true)
    public Estado estado(Long id){
        var d=restauraciones.obtenerDetalle(id);
        return new Estado(id,d.getNumeroSpv(),d.getEstadoActual(),d.getHistorial()==null?null:d.getHistorial().stream().map(x->x.getId()).filter(Objects::nonNull).max(Long::compareTo).orElse(null),Boolean.TRUE.equals(d.getEstadoEsFinal()));
    }
    @Transactional(propagation=Propagation.REQUIRES_NEW)
    public void guardarVenta(Venta v,int a,int b,Long usuario){
        autenticar(usuario);
        if(!Objects.equals(v.tienda(),marcaciones.tienda()))throw new IllegalStateException("Cambió la tienda.");
        marcaciones.guardarDia(v.fecha(),a,b,usuario,v.id(),v.version());
    }
    public record FilaLote(Estado estado,List<String> guias,String observacion,String guiaNueva){}
    @Transactional(readOnly=true)
    public List<String> guias(Long id){
        var d=restauraciones.obtenerDetalle(id);
        return d.getGuias()==null?List.of():d.getGuias().stream().map(g->g.getNumeroGuia()).filter(Objects::nonNull).sorted().toList();
    }
    @Transactional(propagation=Propagation.REQUIRES_NEW)
    public void guardarLote(List<FilaLote> filas,Long destino,String nombre,Long usuario){
        autenticar(usuario);
        if(filas==null||filas.isEmpty()||filas.size()>50||!Set.of("Tienda","Entregado","Validación","Garantía","Devuelto Taller","Borrador").contains(nombre))
            throw new IllegalArgumentException("Lote o destino no compatible.");
        if(filas.stream().map(f->f.estado().id()).distinct().count()!=filas.size())throw new IllegalArgumentException("SPV duplicado.");
        if(restauraciones.estadosAzoe().stream().noneMatch(e->Objects.equals(e.id(),destino)&&nombre.equals(e.nombre())))throw new IllegalStateException("El estado cambió.");
        // Orden estable de bloqueos. Primero se revalida TODO el lote; después se escribe.
        var orden=filas.stream().sorted(Comparator.comparing(f->f.estado().id())).toList();
        for(var f:orden){
            var e=f.estado();var r=rest.bloquearAzoe(e.id()).orElseThrow();
            var ultimo=historial.findByRestauracionIdOrderByFechaDesc(e.id()).stream().map(x->x.getId()).max(Long::compareTo).orElse(null);
            if(!Objects.equals(r.getNumeroSpv(),e.spv())||!Objects.equals(r.getEstadoActual().getNombre(),e.anterior())||!Objects.equals(ultimo,e.evento())||Boolean.TRUE.equals(r.getEstadoActual().getEsFinal())||nombre.equals(e.anterior()))
                throw new IllegalStateException("Cambió el SPV "+e.spv()+".");
            if(!Objects.equals(guias(e.id()),f.guias()))throw new IllegalStateException("Cambió la guía.");
            if("Validación".equals(e.anterior())&&!Set.of("Tienda","Garantía","Devuelto Taller").contains(nombre))throw new IllegalStateException("Resuelve Validación primero.");
            if(f.guiaNueva()!=null&&(!AzoeLotes.admiteGuia(nombre)||!f.guiaNueva().matches("[A-Za-z0-9-]{1,50}")||(!f.guias().isEmpty()&&!f.guias().contains(f.guiaNueva()))))throw new IllegalArgumentException("Guía no compatible con el destino o con las asociaciones existentes.");
            if("Garantía".equals(nombre)&&f.guias().isEmpty()&&(f.guiaNueva()==null||f.guiaNueva().isBlank()))throw new IllegalStateException("Falta guía.");
            if(f.observacion()!=null&&f.observacion().length()>250)throw new IllegalArgumentException("Observación demasiado extensa.");
        }
        for(var f:orden)restauraciones.cambiarEstado(f.estado().id(),CambiarEstadoRequestDTO.builder().idEstadoNuevo(destino).comentario(f.observacion()).numeroGuia(f.guiaNueva()).build(),usuario,List.of());
    }
    @Transactional(propagation=Propagation.REQUIRES_NEW)
    public void guardarAnotacion(Estado esperado,String texto,Long usuario){
        autenticar(usuario);
        if(texto==null||texto.isBlank()||texto.length()>250)throw new IllegalArgumentException("Anotación inválida.");
        var r=rest.bloquearAzoe(esperado.id()).orElseThrow();
        var ultimo=historial.findByRestauracionIdOrderByFechaDesc(esperado.id()).stream().map(x->x.getId()).max(Long::compareTo).orElse(null);
        if(!Objects.equals(r.getNumeroSpv(),esperado.spv())||!Objects.equals(r.getEstadoActual().getNombre(),esperado.anterior())||!Objects.equals(ultimo,esperado.evento()))
            throw new IllegalStateException("El historial cambió.");
        restauraciones.agregarComentario(esperado.id(),texto,usuario,List.of());
    }
    @Transactional(propagation=Propagation.REQUIRES_NEW)
    public void guardarEstado(Estado esperado,Long destino,String nombre,String comentario,Long usuario){
        autenticar(usuario);
        if(!Set.of("Tienda","Entregado","Validación").contains(nombre))throw new IllegalArgumentException("Usa el formulario para ese estado.");
        var r=rest.bloquearAzoe(esperado.id()).orElseThrow();
        var ultimo=historial.findByRestauracionIdOrderByFechaDesc(esperado.id()).stream().map(x->x.getId()).max(Long::compareTo).orElse(null);
        if(!Objects.equals(r.getNumeroSpv(),esperado.spv())||!Objects.equals(r.getEstadoActual().getNombre(),esperado.anterior())||!Objects.equals(ultimo,esperado.evento())||Boolean.TRUE.equals(r.getEstadoActual().getEsFinal()))
            throw new IllegalStateException("La restauración cambió o es final.");
        if(restauraciones.estadosAzoe().stream().noneMatch(e->Objects.equals(e.id(),destino)&&nombre.equals(e.nombre())))throw new IllegalStateException("El estado cambió.");
        // Reutiliza todas las reglas de negocio y auditoría del servicio existente.
        restauraciones.cambiarEstado(esperado.id(),CambiarEstadoRequestDTO.builder().idEstadoNuevo(destino).comentario(comentario).build(),usuario,List.of());
    }
}
