package com.helpdeskpro.helpdeskpro_backend.repository;

import com.helpdeskpro.helpdeskpro_backend.model.Incidencia;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

import java.util.Optional;

public interface IncidenciaRepository extends JpaRepository<Incidencia, String> {
    Optional<Incidencia> findByEventoId(Long eventoId);

    // Una sola consulta con evento, cliente y moneda (RDS tiene alta latencia por consulta).
    @Query("select i from Incidencia i join fetch i.evento left join fetch i.cliente left join fetch i.moneda")
    List<Incidencia> findAllConDetalle();
}
