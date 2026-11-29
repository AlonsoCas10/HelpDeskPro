package com.helpdeskpro.helpdeskpro_backend.contexto;

import java.util.ArrayList;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonIgnore;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(
    name = "deudor",
    uniqueConstraints = {
        @UniqueConstraint(
            name = "UK_deudor_ruc",
            columnNames = "ruc"
        )
    }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Deudor {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "razon_social", length = 50, nullable = false)
    private String razonSocial;

    @Column(name = "ruc", length = 11, nullable = false, unique = true)
    private String ruc;

    private String dominioAutorizado;
    private String correoAutorizado;

    private boolean activo;

    @Builder.Default
    @JsonIgnore
    @OneToMany(
        mappedBy = "deudor",
        fetch = FetchType.LAZY,
        cascade = CascadeType.ALL,
        orphanRemoval = true
    )
    private List<ClienteDeudor> relacionesClientes = new ArrayList<>();
}