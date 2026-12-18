package com.sena.meciccolombia.mediccolombia.domain;

import jakarta.persistence.*;

/** Dedicated aggregate; Hibernate's existing LAB schema update creates this
 * additive table. Writes are performed atomically by AuroraLayoutStore. */
@Entity
@Table(name="aurora_layout_preference")
public class AuroraLayoutPreference {
    @Id
    @Column(name="usuario_id")
    private Long usuarioId;
    @OneToOne(fetch=FetchType.LAZY, optional=false)
    @JoinColumn(name="usuario_id", insertable=false, updatable=false,
        foreignKey=@ForeignKey(name="fk_aurora_layout_usuario"))
    private Usuario usuario;
    @Column(nullable=false)
    private long revision;
    @Column(nullable=false,columnDefinition="LONGTEXT")
    private String payload;
    protected AuroraLayoutPreference() {}
}
