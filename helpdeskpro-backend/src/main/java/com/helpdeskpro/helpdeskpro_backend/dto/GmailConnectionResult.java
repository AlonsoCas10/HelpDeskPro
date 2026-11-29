package com.helpdeskpro.helpdeskpro_backend.dto;

/** Resultado de la prueba de conexión con Gmail. */
public record GmailConnectionResult(
        String status,
        String emailAddress,
        Integer messagesTotal,
        Integer threadsTotal) {
}
