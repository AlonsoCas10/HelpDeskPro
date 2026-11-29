package com.helpdeskpro.helpdeskpro_backend.dto;

/** Metadatos de un adjunto de Gmail (no su contenido). */
public record AttachmentMetadata(
        String name,
        String mimeType,
        String extension) {
}
