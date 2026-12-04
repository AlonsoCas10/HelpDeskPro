package com.helpdeskpro.helpdeskpro_backend.correlacion;

import java.time.LocalDateTime;

public record CorrelacionResponse(
        Long id,
        EstadoCorrelacion estado,
        ConfianzaCorrelacion nivelConfianza,
        Long clienteId,
        String clienteRazonSocial,
        Long deudorId,
        String deudorRazonSocial,
        CoincidenciaCorrelacionResponse coincidencia,
        LocalDateTime fecha) {
}