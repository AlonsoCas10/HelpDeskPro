package com.helpdeskpro.helpdeskpro_backend.configuracion;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface ConfiguracionEmpresaRepository
        extends JpaRepository<ConfiguracionEmpresa, Long> {

        Optional<ConfiguracionEmpresa> findFirstByOrderByIdAsc();
}
