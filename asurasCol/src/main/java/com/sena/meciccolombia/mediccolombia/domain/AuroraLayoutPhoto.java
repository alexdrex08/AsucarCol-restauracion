package com.sena.meciccolombia.mediccolombia.domain;

import jakarta.persistence.*;
import java.io.Serializable;
import java.util.Objects;

/** Private normalized bitmap associated with an opaque Home instance, not with commercial records. */
@Entity
@Table(name="aurora_layout_photo")
@IdClass(AuroraLayoutPhoto.Key.class)
public class AuroraLayoutPhoto {
    @Id @Column(name="usuario_id") private Long usuarioId;
    @Id @Column(name="instance_id",length=38) private String instanceId;
    @ManyToOne(fetch=FetchType.LAZY,optional=false)
    @JoinColumn(name="usuario_id",insertable=false,updatable=false,foreignKey=@ForeignKey(name="fk_aurora_photo_layout"))
    private AuroraLayoutPreference layout;
    @Lob @Column(name="jpeg",nullable=false,columnDefinition="MEDIUMBLOB") private byte[] jpeg;
    protected AuroraLayoutPhoto(){}
    public static class Key implements Serializable {
        private Long usuarioId;
        private String instanceId;
        public Key(){}
        @Override public boolean equals(Object o){return o instanceof Key k&&Objects.equals(usuarioId,k.usuarioId)&&Objects.equals(instanceId,k.instanceId);}
        @Override public int hashCode(){return Objects.hash(usuarioId,instanceId);}
    }
}
