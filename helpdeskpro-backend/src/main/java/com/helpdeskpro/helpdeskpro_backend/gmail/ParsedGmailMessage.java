package com.helpdeskpro.helpdeskpro_backend.gmail;

import java.util.List;

/** Correo de Gmail ya normalizado: lo produce GoogleGmailMessageParser y lo consumen el servicio, la persistencia y Pub/Sub. */
public record ParsedGmailMessage(
        String messageId,
        String threadId,
        String from,
        String senderName,
        String senderAddress,
        String senderDomain,
        String to,
        String subject,
        String date,
        List<String> labelIds,
        String textBody,
        String htmlBody,
        List<String> links,
        List<AttachmentMetadata> attachments) {
    public ParsedGmailMessage(
            String messageId,
            String threadId,
            String from,
            String to,
            String subject,
            String date,
            List<String> labelIds,
            String textBody,
            String htmlBody) {
        this(messageId, threadId, from, null, null, null, to, subject, date, labelIds, textBody, htmlBody, List.of(), List.of());
    }
}
