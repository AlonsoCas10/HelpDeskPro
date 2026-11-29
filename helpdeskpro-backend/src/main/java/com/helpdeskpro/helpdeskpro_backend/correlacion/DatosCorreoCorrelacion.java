package com.helpdeskpro.helpdeskpro_backend.correlacion;

import java.math.BigDecimal;

public record DatosCorreoCorrelacion(
        String correoRemitente,
        String dominioRemitente,
        String asunto,
        String contenido,
        String rucDetectado,
        String razonSocialDetectada,
        BigDecimal montoDetectado,
        String monedaDetectada) {
}