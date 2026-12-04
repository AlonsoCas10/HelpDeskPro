package com.helpdeskpro.helpdeskpro_backend.correlacion;

import com.helpdeskpro.helpdeskpro_backend.contexto.Cliente;
import com.helpdeskpro.helpdeskpro_backend.contexto.Deudor;
import com.helpdeskpro.helpdeskpro_backend.evento.Evento;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;


@Entity
@Table(
    name = "correlacion",
    uniqueConstraints = {
        @UniqueConstraint(
            name = "UK_correlacion_coincidencia",
            columnNames = "id_coincidencia"
        )
    }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Correlacion {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    @Column(
        name = "estado",
        length = 50,
        nullable = false
    )
    private EstadoCorrelacion estado;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(
        name = "id_cliente"
    )
    private Cliente cliente;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(
        name = "id_deudor"
    )
    private Deudor deudor;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "id_evento", nullable = false, unique = true)
    private Evento evento;

    @Enumerated(EnumType.STRING)
    @Column(
        name = "nivel_confianza",
        length = 50,
        nullable = false
    )
    private ConfianzaCorrelacion nivelConfianza;

    @OneToOne(
        fetch = FetchType.LAZY,
        optional = false,
        cascade = CascadeType.ALL,
        orphanRemoval = true
    )
    @JoinColumn(
        name = "id_coincidencia",
        nullable = false,
        unique = true
    )
    private Coincidencia coincidencia;

    @Column(name = "fecha", nullable = false)
    private LocalDateTime fecha;

    @PrePersist
    private void asignarFecha() {
        if (fecha == null) {
            fecha = LocalDateTime.now();
        }
    }
}