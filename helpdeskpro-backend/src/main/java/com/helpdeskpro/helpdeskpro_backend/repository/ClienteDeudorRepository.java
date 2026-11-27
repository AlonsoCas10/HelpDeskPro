package com.helpdeskpro.helpdeskpro_backend.repository;

import com.helpdeskpro.helpdeskpro_backend.model.ClienteDeudor;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ClienteDeudorRepository extends JpaRepository<ClienteDeudor, Long> {

    boolean existsByCliente_IdAndDeudor_Id(Long clienteId, Long deudorId);
}