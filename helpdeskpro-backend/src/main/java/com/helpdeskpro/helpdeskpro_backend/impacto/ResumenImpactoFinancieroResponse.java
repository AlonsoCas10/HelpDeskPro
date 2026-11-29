package com.helpdeskpro.helpdeskpro_backend.impacto;

import java.math.BigDecimal;
import java.util.List;

/**
 * Totales del impacto financiero de todas las incidencias, para el Dashboard.
 * Son estimaciones potenciales: no representan pérdidas confirmadas.
 */
public record ResumenImpactoFinancieroResponse(
        String moneda,
        BigDecimal umbralRelevante,
        int incidenciasTotales,
        int incidenciasEstimables,
        BigDecimal exposicionDirectaTotal,
        BigDecimal volumenAfectadoTotal,
        BigDecimal perdidaIngresosTotal,
        BigDecimal exposicionRiesgoAltoCritico,
        List<PorNivelRiesgo> porNivelRiesgo,
        List<PorCategoria> porCategoria,
        List<PorCliente> porCliente,
        List<Principal> principales) {

    // Agrupado por el nivel de riesgo del correo (Risk Score), la misma escala
    // que los demás gráficos del Dashboard.
    public record PorNivelRiesgo(
            String nivel,
            int incidencias,
            BigDecimal exposicionDirecta) {
    }

    public record PorCliente(
            String cliente,
            int incidencias,
            BigDecimal exposicionDirecta,
            BigDecimal volumenAfectado) {
    }

    public record PorCategoria(
            String categoria,
            int cantidad,
            BigDecimal exposicionDirecta) {
    }

    public record Principal(
            Long eventoId,
            String codigo,
            String cliente,
            String categoria,
            String nivelRiesgo,
            BigDecimal exposicionDirecta) {
    }
}
