package com.sena.meciccolombia.mediccolombia.dao;

import com.sena.meciccolombia.mediccolombia.domain.PresupuestoMarcacion;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface PresupuestoMarcacionDAO extends JpaRepository<PresupuestoMarcacion,Long> {
    Optional<PresupuestoMarcacion> findByTiendaAndInicioSemana(String tienda, LocalDate fecha);
    List<PresupuestoMarcacion> findByTiendaAndInicioSemanaBetweenOrderByInicioSemanaAsc(String tienda, LocalDate desde, LocalDate hasta);
}
