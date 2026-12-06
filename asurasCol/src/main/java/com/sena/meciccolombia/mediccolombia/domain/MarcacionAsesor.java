package com.sena.meciccolombia.mediccolombia.domain;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;

@Entity
@Table(name="marcacion_asesor",uniqueConstraints=@UniqueConstraint(columnNames={"tienda","fecha","codigo_asesor"}))
@Getter @Setter @NoArgsConstructor
public class MarcacionAsesor {
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
    @Column(nullable=false,length=4) private String tienda;
    @Column(nullable=false) private LocalDate fecha;
    @Column(name="codigo_asesor",nullable=false,length=30) private String codigoAsesor;
    @Column(nullable=false) private int marcaciones;
    @Column(nullable=false) private int facturas;
    @Column(nullable=false) private Long registradoPor;
    @Version private Long version;
}
