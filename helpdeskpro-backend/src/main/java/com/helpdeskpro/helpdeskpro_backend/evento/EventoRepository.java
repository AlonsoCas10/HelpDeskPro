package com.helpdeskpro.helpdeskpro_backend.evento;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface EventoRepository extends JpaRepository<Evento, Long> {

    Optional<Evento> findByIdGmailMessage(String idGmailMessage);

}