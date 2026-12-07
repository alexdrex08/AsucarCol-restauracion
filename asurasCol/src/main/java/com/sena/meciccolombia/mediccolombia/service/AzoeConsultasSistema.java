package com.sena.meciccolombia.mediccolombia.service;

import java.util.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import com.sena.meciccolombia.mediccolombia.dao.*;
import com.sena.meciccolombia.mediccolombia.security.MyUserDetails;
import com.sena.meciccolombia.mediccolombia.web.dto.response.ClienteResponseDTO;
import com.sena.meciccolombia.mediccolombia.component.ClienteMapper;

@Service @RequiredArgsConstructor
public class AzoeConsultasSistema {
    private final UsuarioDAO usuarios;
    private final ClienteDAO clientes;
    private final ClienteMapper mapper;
    private final ConfiguracionUsuarioService preferencias;
    private final ConfiguracionSistemaService sistema;
    private static final List<String> PERSONALES=List.of("tema","aurora_cristal_sense","aurora_workspace","filas_por_pagina","filas_dashboard","idioma");
    private static final List<String> GLOBALES=List.of("nombre_sistema","nombre_empresa","version_sistema","TIENDA_CODIGO","TIENDA_REGION");
    public boolean admin(){
        var auth=SecurityContextHolder.getContext().getAuthentication();
        return auth!=null && auth.getPrincipal() instanceof MyUserDetails u && "ADMIN".equals(u.getRol());
    }
    public long totalUsuarios(){return usuarios.count();}
    public String prefijo(){String cod=sistema.obtenerValor("TIENDA_CODIGO");return cod!=null&&cod.matches("[0-9]{1,4}")?cod:null;}
    public Map<String,String> personales(Long id){
        var auth=SecurityContextHolder.getContext().getAuthentication();
        if(auth==null||!(auth.getPrincipal() instanceof MyUserDetails u)||!Objects.equals(id,u.getId()))return Map.of();
        var result=new LinkedHashMap<String,String>();
        var valores=preferencias.obtenerPreferenciasUsuario(id);
        for(String clave:PERSONALES)if(valores.get(clave)!=null)result.put(clave,valores.get(clave));
        return result;
    }
    public Map<String,String> globales(){
        if(!admin())return Map.of();
        var result=new LinkedHashMap<String,String>();
        for(String clave:GLOBALES){String valor=sistema.obtenerValor(clave);if(valor!=null)result.put(clave,valor);}
        return result;
    }
    public record Pagina(long total,boolean siguiente,List<ClienteResponseDTO> filas){}
    public Pagina clientes(boolean incompletos,int pagina){
        var p=PageRequest.of(pagina,8,Sort.by("nombreCliente","id"));
        var resultado=incompletos?clientes.incompletosAzoe(p):clientes.findByActivoTrue(p);
        return new Pagina(resultado.getTotalElements(),resultado.hasNext(),resultado.getContent().stream().map(mapper::toResponseDTO).toList());
    }
    public Optional<ClienteResponseDTO> documento(String id){return clientes.findByIdentificacion(id).filter(c->Boolean.TRUE.equals(c.getActivo())).map(mapper::toResponseDTO);}
}
