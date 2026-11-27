package com.helpdeskpro.helpdeskpro_backend.service;


import com.helpdeskpro.helpdeskpro_backend.model.ConfiguracionEmpresa;
import com.helpdeskpro.helpdeskpro_backend.repository.ConfiguracionEmpresaRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

@Service
public class ConfiguracionEmpresaService {

    private final ConfiguracionEmpresaRepository repository;
    private final MonedaService monedaService;

    public ConfiguracionEmpresaService(
            ConfiguracionEmpresaRepository repository,
            MonedaService monedaService) {
        this.repository = repository;
        this.monedaService = monedaService;
    }

    @Transactional
    public ConfiguracionEmpresa guardar(ConfiguracionEmpresa configuracion) {
        if (configuracion.getMoneda() == null || configuracion.getMoneda().getId() == null) {
            throw new IllegalArgumentException("Debe seleccionar una moneda válida.");
        }

        configuracion.setMoneda(
                monedaService.buscarPorId(configuracion.getMoneda().getId())
        );

        Optional<ConfiguracionEmpresa> existente = repository.findFirstByOrderByIdAsc();
        if (existente.isEmpty()) {
            return repository.save(configuracion);
        }

        ConfiguracionEmpresa actual = existente.get();
        actual.setNombreEmpresa(configuracion.getNombreEmpresa());
        actual.setMoneda(configuracion.getMoneda());
        actual.setUmbralMontoRelevante(configuracion.getUmbralMontoRelevante());
        actual.setCantidadColaboradores(configuracion.getCantidadColaboradores());
        actual.setAreasCriticas(configuracion.getAreasCriticas());
        actual.setDocumentosRecibidosDiariamente(configuracion.getDocumentosRecibidosDiariamente());
        actual.setPromedioOperacionesDiarias(configuracion.getPromedioOperacionesDiarias());
        actual.setSituacionesRiesgosas(configuracion.getSituacionesRiesgosas());
        actual.setPerdidaMinNoVip(configuracion.getPerdidaMinNoVip());
        actual.setPerdidaMaxNoVip(configuracion.getPerdidaMaxNoVip());
        actual.setPerdidaMinVip(configuracion.getPerdidaMinVip());
        actual.setPerdidaMaxVip(configuracion.getPerdidaMaxVip());

        return repository.save(actual);
    }

    @Transactional(readOnly = true)
    public Optional<ConfiguracionEmpresa> obtenerActual() {
        return repository.findFirstByOrderByIdAsc();
    }
}
