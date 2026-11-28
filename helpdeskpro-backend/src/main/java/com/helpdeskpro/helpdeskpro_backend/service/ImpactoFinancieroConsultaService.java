package com.helpdeskpro.helpdeskpro_backend.service;

import com.helpdeskpro.helpdeskpro_backend.dto.ImpactoFinancieroResponse;
import com.helpdeskpro.helpdeskpro_backend.dto.ResumenImpactoFinancieroResponse;
import com.helpdeskpro.helpdeskpro_backend.enums.CategoriaIncidencia;
import com.helpdeskpro.helpdeskpro_backend.model.Incidencia;
import com.helpdeskpro.helpdeskpro_backend.repository.ConfiguracionEmpresaRepository;
import com.helpdeskpro.helpdeskpro_backend.repository.IncidenciaRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class ImpactoFinancieroConsultaService {

    private final IncidenciaRepository incidenciaRepository;

    private final ConfiguracionEmpresaRepository configuracionEmpresaRepository;

    public ImpactoFinancieroConsultaService(
            IncidenciaRepository incidenciaRepository,
            ConfiguracionEmpresaRepository configuracionEmpresaRepository) {
        this.incidenciaRepository = incidenciaRepository;
        this.configuracionEmpresaRepository = configuracionEmpresaRepository;
    }

    @Transactional(readOnly = true)
    public ImpactoFinancieroResponse obtenerPorEvento(Long eventoId) {
        Incidencia incidencia = incidenciaRepository
                .findByEventoId(eventoId)
                .orElseThrow(() -> new IncidenciaNoEncontradaException(
                        "No existe una incidencia de impacto financiero para el evento "
                                + eventoId + "."
                ));

        boolean estimable = incidencia.getCliente() != null
            && (incidencia.getPerdidaPotencialDirecta() != null
                || incidencia.getVolumenPotencialPorInterrupcion() != null);
        String mensajePotencial = estimable
            ? "Impacto financiero estimado; no representa una pérdida confirmada."
            : "Impacto financiero no estimable por falta de contexto.";

        return new ImpactoFinancieroResponse(
                incidencia.getId(),
                incidencia.getEvento().getId(),
                incidencia.getEvento().getCodigo(),
                incidencia.getCliente() == null ? null : incidencia.getCliente().getId(),
                incidencia.getCliente() == null ? null : incidencia.getCliente().getRuc(),
                incidencia.getCliente() == null ? null : incidencia.getCliente().getRazonSocial(),
                incidencia.getMoneda() == null ? null : incidencia.getMoneda().getNombre(),
                incidencia.getCategoria() == null
                        ? null
                        : normalizarCategoria(incidencia.getCategoria().name()),
                incidencia.getConfiabilidadExposicion() == null
                        ? null
                        : incidencia.getConfiabilidadExposicion().name(),
                incidencia.getPerdidaPotencialDirecta(),
                incidencia.getVolumenPotencialPorInterrupcion(),
                incidencia.getPerdidaPotencialPorInterrupcion(),
                incidencia.getMontoSemanal(),
                incidencia.getMontoDiario(),
                incidencia.getDiasOperativos(),
                incidencia.getTiempoInterrupcion(),
                incidencia.getComision(),
                incidencia.getFuentesCalculo(),
                incidencia.getExplicacionCalculo(),
                incidencia.getFechaCalculo(),
                mensajePotencial
        );
    }

    private String normalizarCategoria(String categoria) {
        return switch (categoria) {
            case "MEDIO" -> "Medio";
            case "ALTO" -> "Alto";
            case "CRITICO" -> "Crítico";
            default -> "Bajo";
        };
    }

    @Transactional(readOnly = true)
    public ResumenImpactoFinancieroResponse resumen() {
        List<Incidencia> incidencias = incidenciaRepository.findAllConDetalle();

        List<Incidencia> estimables = incidencias.stream()
                .filter(i -> i.getCliente() != null
                        && (i.getPerdidaPotencialDirecta() != null
                            || i.getVolumenPotencialPorInterrupcion() != null))
                .toList();

        // Moneda más frecuente entre las incidencias estimables (el MVP trabaja con una sola).
        String moneda = estimables.stream()
                .map(i -> i.getMoneda() == null ? null : i.getMoneda().getNombre())
                .filter(Objects::nonNull)
                .collect(Collectors.groupingBy(Function.identity(), Collectors.counting()))
                .entrySet().stream()
                .max(Map.Entry.comparingByValue())
                .map(Map.Entry::getKey)
                .orElse(null);

        List<ResumenImpactoFinancieroResponse.PorCategoria> porCategoria = new ArrayList<>();
        for (CategoriaIncidencia categoria : CategoriaIncidencia.values()) {
            List<Incidencia> deCategoria = estimables.stream()
                    .filter(i -> i.getCategoria() == categoria)
                    .toList();
            porCategoria.add(new ResumenImpactoFinancieroResponse.PorCategoria(
                    normalizarCategoria(categoria.name()),
                    deCategoria.size(),
                    sumar(deCategoria, Incidencia::getPerdidaPotencialDirecta)));
        }

        // Agrupado por cliente, de mayor a menor exposición directa.
        List<ResumenImpactoFinancieroResponse.PorCliente> porCliente = estimables.stream()
                .collect(Collectors.groupingBy(
                        i -> i.getCliente().getRazonSocial(),
                        java.util.LinkedHashMap::new,
                        Collectors.toList()))
                .entrySet().stream()
                .map(e -> new ResumenImpactoFinancieroResponse.PorCliente(
                        e.getKey(),
                        e.getValue().size(),
                        sumar(e.getValue(), Incidencia::getPerdidaPotencialDirecta),
                        sumar(e.getValue(), Incidencia::getVolumenPotencialPorInterrupcion)))
                .sorted(Comparator.comparing(ResumenImpactoFinancieroResponse.PorCliente::exposicionDirecta)
                        .thenComparing(ResumenImpactoFinancieroResponse.PorCliente::volumenAfectado)
                        .reversed())
                .toList();

        List<ResumenImpactoFinancieroResponse.PorNivelRiesgo> porNivelRiesgo = new ArrayList<>();
        for (String nivel : List.of("Bajo", "Medio", "Alto", "Crítico")) {
            List<Incidencia> deNivel = estimables.stream()
                    .filter(i -> nivel.equals(nivelRiesgo(i.getEvento().getRiskScore())))
                    .toList();
            porNivelRiesgo.add(new ResumenImpactoFinancieroResponse.PorNivelRiesgo(
                    nivel,
                    deNivel.size(),
                    sumar(deNivel, Incidencia::getPerdidaPotencialDirecta)));
        }

        BigDecimal exposicionRiesgoAltoCritico = sumar(
                estimables.stream()
                        .filter(i -> {
                            String nivel = nivelRiesgo(i.getEvento().getRiskScore());
                            return "Alto".equals(nivel) || "Crítico".equals(nivel);
                        })
                        .toList(),
                Incidencia::getPerdidaPotencialDirecta);

        BigDecimal umbral = configuracionEmpresaRepository.findFirstByOrderByIdAsc()
                .map(c -> c.getUmbralMontoRelevante())
                .orElse(null);

        List<ResumenImpactoFinancieroResponse.Principal> principales = estimables.stream()
                .filter(i -> i.getPerdidaPotencialDirecta() != null)
                .sorted(Comparator.comparing(Incidencia::getPerdidaPotencialDirecta).reversed())
                .limit(5)
                .map(i -> new ResumenImpactoFinancieroResponse.Principal(
                        i.getEvento().getId(),
                        i.getEvento().getCodigo(),
                        i.getCliente().getRazonSocial(),
                        i.getCategoria() == null ? null : normalizarCategoria(i.getCategoria().name()),
                        nivelRiesgo(i.getEvento().getRiskScore()),
                        i.getPerdidaPotencialDirecta()))
                .toList();

        return new ResumenImpactoFinancieroResponse(
                moneda,
                umbral,
                incidencias.size(),
                estimables.size(),
                sumar(estimables, Incidencia::getPerdidaPotencialDirecta),
                sumar(estimables, Incidencia::getVolumenPotencialPorInterrupcion),
                sumar(estimables, Incidencia::getPerdidaPotencialPorInterrupcion),
                exposicionRiesgoAltoCritico,
                porNivelRiesgo,
                porCategoria,
                porCliente,
                principales);
    }

    // Mismos rangos que usa el frontend para el Risk Score.
    private static String nivelRiesgo(Integer score) {
        if (score == null) {
            return null;
        }
        if (score <= 25) {
            return "Bajo";
        }
        if (score <= 50) {
            return "Medio";
        }
        if (score <= 75) {
            return "Alto";
        }
        return "Crítico";
    }

    private static BigDecimal sumar(List<Incidencia> incidencias, Function<Incidencia, BigDecimal> campo) {
        return incidencias.stream()
                .map(campo)
                .filter(Objects::nonNull)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    public static class IncidenciaNoEncontradaException
            extends RuntimeException {

        public IncidenciaNoEncontradaException(String mensaje) {
            super(mensaje);
        }
    }
}
