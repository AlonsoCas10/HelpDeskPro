package com.helpdeskpro.helpdeskpro_backend.repository;

import com.helpdeskpro.helpdeskpro_backend.model.ClienteDeudor;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ClienteDeudorRepository extends JpaRepository<ClienteDeudor, Long> {

    boolean existsByCliente_IdAndDeudor_Id(Long clienteId, Long deudorId);

    List<ClienteDeudor> findByCliente_ConfiguracionEmpresa_Id(Long configuracionEmpresaId);
}