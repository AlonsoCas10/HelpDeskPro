package com.helpdeskpro.helpdeskpro_backend.exception;

/** El evento consultado no tiene una incidencia de impacto financiero. */
public class IncidenciaNoEncontradaException extends RuntimeException {

    public IncidenciaNoEncontradaException(String mensaje) {
        super(mensaje);
    }
}
