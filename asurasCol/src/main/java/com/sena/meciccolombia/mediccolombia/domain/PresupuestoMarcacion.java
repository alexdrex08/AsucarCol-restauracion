package com.sena.meciccolombia.mediccolombia.domain;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;

@Entity
@Table(name="presupuesto_marcacion", uniqueConstraints=@UniqueConstraint(columnNames={"tienda","inicio_semana"}))
@Getter @Setter @NoArgsConstructor
public class PresupuestoMarcacion {
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
    @Column(nullable=false,length=4) private String tienda;
    @Column(name="inicio_semana",nullable=false) private LocalDate inicioSemana;
    @Column(nullable=false) private long valor;
    @Column(nullable=false) private Long actualizadoPor;
    @Version private Long version;
}
