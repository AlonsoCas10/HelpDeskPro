package com.helpdeskpro.helpdeskpro_backend.gmail;

/** Metadatos de un adjunto de Gmail (no su contenido). */
public record AttachmentMetadata(
        String name,
        String mimeType,
        String extension) {
}
