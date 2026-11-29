package com.helpdeskpro.helpdeskpro_backend.contexto;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(
    name = "cliente_deudor",
    uniqueConstraints = {
        @UniqueConstraint(
            name = "UK_cliente_deudor",
            columnNames = {"id_cliente", "id_deudor"}
        )
    }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ClienteDeudor {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(
        name = "id_cliente",
        nullable = false
    )
    private Cliente cliente;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(
        name = "id_deudor",
        nullable = false
    )
    private Deudor deudor;
}