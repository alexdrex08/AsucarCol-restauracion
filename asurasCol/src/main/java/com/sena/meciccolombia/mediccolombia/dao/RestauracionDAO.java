package com.sena.meciccolombia.mediccolombia.dao;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.sena.meciccolombia.mediccolombia.domain.Restauracion;

@Repository
public interface RestauracionDAO extends JpaRepository<Restauracion, Long>, org.springframework.data.jpa.repository.JpaSpecificationExecutor<Restauracion> {
    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    @org.springframework.data.jpa.repository.Query("select r from Restauracion r where r.id = :id")
    Optional<Restauracion> bloquearAzoe(@org.springframework.data.repository.query.Param("id") Long id);

    @org.springframework.data.jpa.repository.Query("select r.id from Restauracion r where r.estadoActual.id = :id")
    List<Long> idsPorEstado(@org.springframework.data.repository.query.Param("id") Long id);

    // Scalar results only; a bounded query never loads contact details or history.
    @org.springframework.data.jpa.repository.Query("select r.id, r.numeroSpv, e.nombre from Restauracion r left join r.estadoActual e where r.numeroSpv = :q order by r.id")
    List<Object[]> buscarSpvExacto(@org.springframework.data.repository.query.Param("q") String q, org.springframework.data.domain.Pageable limit);
    @org.springframework.data.jpa.repository.Query("select r.id, r.numeroSpv, e.nombre from Restauracion r left join r.estadoActual e where r.numeroSpv like concat('%', :q) order by r.id")
    List<Object[]> buscarSpvSufijo(@org.springframework.data.repository.query.Param("q") String q, org.springframework.data.domain.Pageable limit);

    // Widget aggregates only: never load client, SPV, history or contact details.
    @org.springframework.data.jpa.repository.Query("select r.estadoActual.esFinal, count(r) from Restauracion r where r.activo = true group by r.estadoActual.esFinal")
    List<Object[]> widgetCountsByFinalState();
    long countByActivoTrueAndFechaCreacionGreaterThanEqualAndFechaCreacionLessThan(java.time.LocalDateTime from, java.time.LocalDateTime through);

    @org.springframework.data.jpa.repository.Query("select r.id, r.numeroSpv, r.estadoActual.nombre, r.fechaCreacion from Restauracion r where r.activo = true and r.fechaCreacion < :until order by r.fechaCreacion desc, r.id desc")
    List<Object[]> widgetRecent(@org.springframework.data.repository.query.Param("until") java.time.LocalDateTime until, org.springframework.data.domain.Pageable page);
    long countByActivoTrueAndFechaEntregaGreaterThanEqualAndFechaEntregaLessThan(java.time.LocalDateTime from, java.time.LocalDateTime through);

    Optional<Restauracion> findByNumeroSpv(String numeroSpv);
    List<Restauracion> findByNumeroSpvEndingWithOrderByIdAsc(String sufijo);

    List<Restauracion> findByClienteId(Long clienteId);

    List<Restauracion> findByEstadoActualId(Long estadoId);

    List<Restauracion> findByClienteIdentificacion(String identificacion);

    long countByEstadoActualId(Long estadoId);

    List<Restauracion> findByUsuarioRegistraId(Long idUsuario);

    List<Restauracion> findByUsuarioEntregaId(Long idUsuario);
}