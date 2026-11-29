package com.helpdeskpro.helpdeskpro_backend.exception;

/** Falta configuración de Gmail o la conexión no es válida. */
public class GoogleGmailConfigurationException extends RuntimeException {

    public GoogleGmailConfigurationException(String message) {
        super(message);
    }
}
