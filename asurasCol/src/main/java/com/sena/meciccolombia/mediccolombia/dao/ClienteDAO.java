package com.sena.meciccolombia.mediccolombia.dao;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.sena.meciccolombia.mediccolombia.domain.Cliente;

@Repository
public interface ClienteDAO extends JpaRepository<Cliente, Long>{

    @org.springframework.data.jpa.repository.Query("select c.id, c.nombreCliente, c.identificacion from Cliente c where c.activo = true and c.identificacion = :q order by c.id")
    List<Object[]> buscarDocumentoGlobal(@org.springframework.data.repository.query.Param("q") String q, org.springframework.data.domain.Pageable limit);
    @org.springframework.data.jpa.repository.Query("select c.id, c.nombreCliente, c.identificacion from Cliente c where c.activo = true and lower(c.nombreCliente) like concat('%', lower(:q), '%') order by c.nombreCliente, c.id")
    List<Object[]> buscarNombreGlobal(@org.springframework.data.repository.query.Param("q") String q, org.springframework.data.domain.Pageable limit);

    Optional<Cliente> findByIdentificacion(String identificacion);

    List<Cliente> findByActivoTrue();
    org.springframework.data.domain.Page<Cliente> findByActivoTrue(org.springframework.data.domain.Pageable pageable);

    @org.springframework.data.jpa.repository.Query("select c from Cliente c where c.activo = true and (not exists (select t.id from Telefono t where t.cliente = c and t.numero is not null and trim(t.numero) <> '') or not exists (select m.id from Correo m where m.cliente = c and m.correoElectronico is not null and trim(m.correoElectronico) <> ''))")
    org.springframework.data.domain.Page<Cliente> incompletosAzoe(org.springframework.data.domain.Pageable pageable);

    
}
