package com.helpdeskpro.helpdeskpro_backend.dto;

import com.helpdeskpro.helpdeskpro_backend.model.ConfiguracionEmpresa;
import com.helpdeskpro.helpdeskpro_backend.model.Moneda;

import java.math.BigDecimal;

/**
 * Configuración de empresa tal como la recibe el frontend.
 * Mismos nombres de campo que la entidad, para no cambiar el JSON de GET/POST /configuracion.
 */
public record ConfiguracionEmpresaResponse(
        Long id,
        String nombreEmpresa,
        MonedaResponse moneda,
        BigDecimal umbralMontoRelevante,
        Integer cantidadColaboradores,
        String areasCriticas,
        String documentosRecibidosDiariamente,
        Integer promedioOperacionesDiarias,
        String situacionesRiesgosas,
        BigDecimal perdidaMinNoVip,
        BigDecimal perdidaMaxNoVip,
        BigDecimal perdidaMinVip,
        BigDecimal perdidaMaxVip) {

    public record MonedaResponse(Long id, String nombre) {

        static MonedaResponse desde(Moneda moneda) {
            return moneda == null ? null : new MonedaResponse(moneda.getId(), moneda.getNombre());
        }
    }

    public static ConfiguracionEmpresaResponse desde(ConfiguracionEmpresa c) {
        return new ConfiguracionEmpresaResponse(
                c.getId(),
                c.getNombreEmpresa(),
                MonedaResponse.desde(c.getMoneda()),
                c.getUmbralMontoRelevante(),
                c.getCantidadColaboradores(),
                c.getAreasCriticas(),
                c.getDocumentosRecibidosDiariamente(),
                c.getPromedioOperacionesDiarias(),
                c.getSituacionesRiesgosas(),
                c.getPerdidaMinNoVip(),
                c.getPerdidaMaxNoVip(),
                c.getPerdidaMinVip(),
                c.getPerdidaMaxVip());
    }
}
