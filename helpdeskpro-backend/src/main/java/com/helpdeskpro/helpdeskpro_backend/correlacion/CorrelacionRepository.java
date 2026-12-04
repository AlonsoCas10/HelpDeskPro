package com.helpdeskpro.helpdeskpro_backend.correlacion;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface CorrelacionRepository extends JpaRepository<Correlacion, Long> {

	Optional<Correlacion> findByEvento_Id(Long eventoId);
}