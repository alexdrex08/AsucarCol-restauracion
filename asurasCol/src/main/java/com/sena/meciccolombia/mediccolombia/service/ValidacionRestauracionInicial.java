package com.sena.meciccolombia.mediccolombia.service;
import com.sena.meciccolombia.mediccolombia.dao.EstadoRestauracionDAO;
import com.sena.meciccolombia.mediccolombia.domain.EstadoRestauracion;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.ApplicationArguments;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import lombok.RequiredArgsConstructor;
@Component @RequiredArgsConstructor
public class ValidacionRestauracionInicial implements ApplicationRunner {
    private final EstadoRestauracionDAO estados;
    @Override @Transactional
    public void run(ApplicationArguments args){
        if(estados.findByNombre("Validación").isPresent())return;
        int orden=estados.findAll().stream().map(EstadoRestauracion::getOrden).filter(java.util.Objects::nonNull).max(Integer::compareTo).orElse(0)+1;
        estados.save(EstadoRestauracion.builder().nombre("Validación").descripcion("Producto físicamente en tienda, pendiente de decisión; no disponible para entrega.").orden(orden).esFinal(false).build());
    }
}