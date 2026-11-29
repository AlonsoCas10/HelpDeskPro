package com.helpdeskpro.helpdeskpro_backend.configuracion;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.Optional;

@Repository
public interface UsuarioCriticoRepository
        extends JpaRepository<UsuarioCritico, Long> {

        Optional<UsuarioCritico> findByCorreoIgnoreCase(String correo);

        void deleteByConfiguracionEmpresa_Id(Long configuracionEmpresaId);

}