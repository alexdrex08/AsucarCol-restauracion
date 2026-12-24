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

    // Reviewed aggregate projections; no record identifiers or customer columns.
    @org.springframework.data.jpa.repository.Query("select e.nombre, count(r) from Restauracion r left join r.estadoActual e where r.activo = true group by e.nombre")
    List<Object[]> widgetCountsByStateName();
    @org.springframework.data.jpa.repository.Query("select t.descripcion, count(r) from Restauracion r left join r.tipoRestauracion t where r.activo = true group by t.descripcion")
    List<Object[]> widgetCountsByTypeName();
    @org.springframework.data.jpa.repository.Query("select year(r.fechaCreacion), month(r.fechaCreacion), day(r.fechaCreacion), count(r) from Restauracion r where r.activo = true and r.fechaCreacion >= :start and r.fechaCreacion < :until group by year(r.fechaCreacion), month(r.fechaCreacion), day(r.fechaCreacion)")
    List<Object[]> widgetDailyCreated(@org.springframework.data.repository.query.Param("start") java.time.LocalDateTime start, @org.springframework.data.repository.query.Param("until") java.time.LocalDateTime until);

    // Shared Azoe filter universe: same creation-date, owner, current-state and client
    // semantics as consultarAzoe. All values are typed parameters, not query text.
    String AZOE_FILTER = " where (:usuario is null or r.usuarioRegistra.id = :usuario)"
            + " and (:estado is null or e.id = :estado)"
            + " and (:cliente is null or r.cliente.id = :cliente)"
            + " and (:desde is null or r.fechaCreacion >= :desde)"
            + " and (:hasta is null or r.fechaCreacion < :hasta)";
    String AZOE_FROM = " from Restauracion r left join r.estadoActual e";

    @org.springframework.data.jpa.repository.Query("select r.id, r.numeroSpv" + AZOE_FROM + AZOE_FILTER + " order by r.fechaCreacion desc, r.id desc")
    List<Object[]> referenciasAzoe(@org.springframework.data.repository.query.Param("usuario") Long usuario,
            @org.springframework.data.repository.query.Param("estado") Long estado, @org.springframework.data.repository.query.Param("cliente") Long cliente,
            @org.springframework.data.repository.query.Param("desde") java.time.LocalDateTime desde, @org.springframework.data.repository.query.Param("hasta") java.time.LocalDateTime hasta,
            org.springframework.data.domain.Pageable limit);

    @org.springframework.data.jpa.repository.Query("select e.id, e.nombre, count(r)" + AZOE_FROM + AZOE_FILTER + " group by e.id, e.nombre order by e.nombre, e.id")
    List<Object[]> gruposEstadoAzoe(@org.springframework.data.repository.query.Param("usuario") Long usuario,
            @org.springframework.data.repository.query.Param("estado") Long estado, @org.springframework.data.repository.query.Param("cliente") Long cliente,
            @org.springframework.data.repository.query.Param("desde") java.time.LocalDateTime desde, @org.springframework.data.repository.query.Param("hasta") java.time.LocalDateTime hasta,
            org.springframework.data.domain.Pageable limit);

    @org.springframework.data.jpa.repository.Query("select year(r.fechaCreacion), month(r.fechaCreacion), day(r.fechaCreacion), count(r)" + AZOE_FROM + AZOE_FILTER
            + " group by year(r.fechaCreacion), month(r.fechaCreacion), day(r.fechaCreacion) order by year(r.fechaCreacion), month(r.fechaCreacion), day(r.fechaCreacion)")
    List<Object[]> diasAzoe(@org.springframework.data.repository.query.Param("usuario") Long usuario,
            @org.springframework.data.repository.query.Param("estado") Long estado, @org.springframework.data.repository.query.Param("cliente") Long cliente,
            @org.springframework.data.repository.query.Param("desde") java.time.LocalDateTime desde, @org.springframework.data.repository.query.Param("hasta") java.time.LocalDateTime hasta,
            org.springframework.data.domain.Pageable limit);

    @org.springframework.data.jpa.repository.Query("select r.id, r.numeroSpv, e.id" + AZOE_FROM + " where r.id in :ids")
    List<Object[]> estadosReferenciasAzoe(@org.springframework.data.repository.query.Param("ids") List<Long> ids);

    Optional<Restauracion> findByNumeroSpv(String numeroSpv);
    List<Restauracion> findByNumeroSpvEndingWithOrderByIdAsc(String sufijo);

    List<Restauracion> findByClienteId(Long clienteId);

    List<Restauracion> findByEstadoActualId(Long estadoId);

    List<Restauracion> findByClienteIdentificacion(String identificacion);

    long countByEstadoActualId(Long estadoId);

    List<Restauracion> findByUsuarioRegistraId(Long idUsuario);

    List<Restauracion> findByUsuarioEntregaId(Long idUsuario);
}
