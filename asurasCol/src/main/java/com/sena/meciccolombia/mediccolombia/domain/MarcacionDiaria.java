package com.sena.meciccolombia.mediccolombia.domain;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;

@Entity
@Table(name="marcacion_diaria", uniqueConstraints=@UniqueConstraint(columnNames={"tienda","fecha"}))
@Getter @Setter @NoArgsConstructor
public class MarcacionDiaria {
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY)
    private Long id;
    @Column(nullable=false,length=4) private String tienda;
    @Column(nullable=false) private LocalDate fecha;
    @Column(nullable=false) private int cantidadA;
    @Column(nullable=false) private int cantidadB;
    // Precio histórico congelado en cada registro.
    @Column(nullable=false) private long tarifaA;
    @Column(nullable=false) private long tarifaB;
    @Column(nullable=false) private Long registradoPor;
    @Version private Long version;
    public long getUnidades() { return (long)cantidadA + cantidadB; }
    public long getVenta() { return cantidadA * tarifaA + cantidadB * tarifaB; }
}
