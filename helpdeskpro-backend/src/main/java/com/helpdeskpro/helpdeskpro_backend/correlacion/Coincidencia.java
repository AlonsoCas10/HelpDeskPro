package com.helpdeskpro.helpdeskpro_backend.correlacion;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "coincidencia")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Coincidencia {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "razon_social")
    private Boolean razonSocial;

    @Column(name = "dominio")
    private Boolean dominio;

    @Column(name = "correo")
    private Boolean correo;

    @Column(name = "ruc")
    private Boolean ruc;

    @Column(name = "cliente_deudor")
    private Boolean clienteDeudor;

    @Column(name = "monto")
    private Boolean monto;

    @Column(name = "moneda")
    private Boolean moneda;

    @Column(name = "cliente_activo")
    private Boolean clienteActivo;

    @Column(name = "cliente_unico")
    private Boolean clienteUnico;

    @JsonIgnore
    @OneToOne(
        mappedBy = "coincidencia",
        fetch = FetchType.LAZY
    )
    private Correlacion correlacion;
}