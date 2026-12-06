package com.sena.meciccolombia.mediccolombia.dao;

import com.sena.meciccolombia.mediccolombia.domain.MarcacionAsesor;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface MarcacionAsesorDAO extends JpaRepository<MarcacionAsesor,Long> {
    Optional<MarcacionAsesor> findByTiendaAndFechaAndCodigoAsesor(String tienda, LocalDate fecha, String codigo);
    List<MarcacionAsesor> findByTiendaAndFechaBetweenOrderByFechaAscCodigoAsesorAsc(String tienda, LocalDate desde, LocalDate hasta);
}
