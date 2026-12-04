package com.helpdeskpro.helpdeskpro_backend.correlacion;

public record CoincidenciaCorrelacionResponse(
        Boolean dominio,
        Boolean correo,
        Boolean ruc,
        Boolean razonSocial,
        Boolean clienteDeudor,
        Boolean monto,
        Boolean moneda,
        Boolean clienteActivo,
        Boolean clienteUnico) {
}