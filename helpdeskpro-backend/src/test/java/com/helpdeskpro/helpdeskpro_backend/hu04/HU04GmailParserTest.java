package com.helpdeskpro.helpdeskpro_backend.hu04;

import com.google.api.services.gmail.model.Message;
import com.google.api.services.gmail.model.MessagePart;
import com.google.api.services.gmail.model.MessagePartBody;
import com.google.api.services.gmail.model.MessagePartHeader;
import com.helpdeskpro.helpdeskpro_backend.gmail.AttachmentMetadata;
import com.helpdeskpro.helpdeskpro_backend.gmail.GoogleGmailMessageParser;
import com.helpdeskpro.helpdeskpro_backend.gmail.ParsedGmailMessage;

import static org.junit.jupiter.api.Assertions.assertAll;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

import java.nio.charset.Charset;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Base64;
import java.util.List;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

/**
 * HU04 — Integración con Gmail: lectura (normalización) de los correos.
 *
 * Gmail entrega cada correo como un árbol de partes (texto, HTML, adjuntos) con el contenido
 * codificado en Base64. El parser lo convierte en datos simples que el resto del sistema analiza:
 * remitente, dominio, asunto, cuerpo, enlaces y adjuntos.
 *
 * Si el parser se equivoca, todo el análisis posterior (Risk Score, correlación) parte de datos
 * falsos. Estas pruebas arman correos "a mano", sin conectarse a Gmail.
 */
class HU04GmailParserTest {

    private final GoogleGmailMessageParser parser = new GoogleGmailMessageParser();

    // ---------------------------------------------------------------------
    // Ayudas para armar correos como los entrega la API de Gmail
    // ---------------------------------------------------------------------

    private static MessagePartHeader encabezado(String nombre, String valor) {
        return new MessagePartHeader().setName(nombre).setValue(valor);
    }

    /** Parte de texto con el contenido en Base64, como lo envía Gmail. */
    private static MessagePart texto(String mimeType, String contenido, Charset charset) {
        String base64 = Base64.getUrlEncoder().encodeToString(contenido.getBytes(charset));
        return new MessagePart()
                .setMimeType(mimeType)
                .setHeaders(List.of(encabezado("Content-Type", mimeType + "; charset=" + charset.name())))
                .setBody(new MessagePartBody().setData(base64));
    }

    /** Adjunto: Gmail solo entrega su nombre, tipo e identificador; el contenido se pide aparte. */
    private static MessagePart adjunto(String nombreArchivo, String mimeType) {
        return new MessagePart()
                .setMimeType(mimeType)
                .setFilename(nombreArchivo)
                .setBody(new MessagePartBody().setAttachmentId("adj-" + nombreArchivo));
    }

    private static Message correo(String from, String asunto, MessagePart... partes) {
        List<MessagePartHeader> encabezados = new ArrayList<>();
        if (from != null) {
            encabezados.add(encabezado("From", from));
        }
        encabezados.add(encabezado("To", "operaciones@factoring.pe"));
        encabezados.add(encabezado("Subject", asunto));
        encabezados.add(encabezado("Date", "Mon, 1 Dec 2026 09:15:00 -0500"));
        MessagePart raiz = new MessagePart()
                .setMimeType("multipart/mixed")
                .setHeaders(encabezados)
                .setParts(List.of(partes));
        return new Message().setId("msg-001").setThreadId("hilo-001").setPayload(raiz);
    }

    // ---------------------------------------------------------------------
    // Pruebas
    // ---------------------------------------------------------------------

    @Test
    @DisplayName("HU04-CP-U-08 Un correo completo se convierte en datos listos para analizar")
    void HU04_CP_U_08_normalizar_mensaje_completo() {
        // Dado: un correo real de un cliente, con texto, un enlace y una factura en PDF.
        Message mensaje = correo(
                "Empresa ABC <Pagos@EmpresaABC.com>",
                "Factura F001-123",
                texto("text/plain", "Revise la factura en https://portal.empresaabc.com/f001", StandardCharsets.UTF_8),
                adjunto("F001-123.pdf", "application/pdf"));

        // Cuando: el parser lo procesa.
        ParsedGmailMessage resultado = parser.parse(mensaje);

        // Entonces: cada dato queda separado y normalizado (correo y dominio en minúsculas).
        assertAll(
                () -> assertEquals("msg-001", resultado.messageId()),
                () -> assertEquals("Empresa ABC", resultado.senderName()),
                () -> assertEquals("pagos@empresaabc.com", resultado.senderAddress(), "el correo se guarda en minúsculas"),
                () -> assertEquals("empresaabc.com", resultado.senderDomain(), "el dominio es lo que se compara con el contexto"),
                () -> assertEquals("Factura F001-123", resultado.subject()),
                () -> assertEquals(List.of("https://portal.empresaabc.com/f001"), resultado.links()),
                () -> assertEquals(1, resultado.attachments().size()),
                () -> assertEquals("pdf", resultado.attachments().get(0).extension()));
    }

    @Test
    @DisplayName("HU04-CP-U-09 Si el remitente no trae nombre visible, no se inventa uno")
    void HU04_CP_U_09_dato_ausente_no_se_inventa() {
        // Dado: el remitente viene solo como dirección, sin nombre.
        Message mensaje = correo("pagos@empresaabc.com", "Factura",
                texto("text/plain", "Hola", StandardCharsets.UTF_8));

        ParsedGmailMessage resultado = parser.parse(mensaje);

        // Entonces: el nombre queda ausente (null), no se rellena con la dirección ni con "Desconocido".
        assertAll(
                () -> assertNull(resultado.senderName(), "un dato ausente se representa como ausente (GML-04)"),
                () -> assertEquals("pagos@empresaabc.com", resultado.senderAddress()));
    }

    @Test
    @DisplayName("HU04-CP-U-13 El nombre visible puede mentir: se analiza el dominio real del remitente")
    void HU04_CP_U_13_nombre_visible_falso_no_engana_al_analisis() {
        // Dado: un estafador pone "Banco BCP" como nombre visible, pero su dirección es de otro dominio.
        // El usuario en su bandeja ve "Banco BCP"; el sistema no debe dejarse engañar.
        Message mensaje = correo("\"Banco BCP\" <alertas@bcp-seguridad.xyz>", "Su cuenta será bloqueada",
                texto("text/plain", "Ingrese de inmediato", StandardCharsets.UTF_8));

        ParsedGmailMessage resultado = parser.parse(mensaje);

        // Entonces: el nombre se guarda aparte y el dominio que se analiza es el verdadero.
        assertAll(
                () -> assertEquals("Banco BCP", resultado.senderName(), "el nombre visible se conserva sin comillas"),
                () -> assertEquals("bcp-seguridad.xyz", resultado.senderDomain(), "el dominio real queda al descubierto"));
    }

    @Test
    @DisplayName("HU04-CP-U-14 Doble extensión: «factura.pdf.exe» se registra como ejecutable (.exe)")
    void HU04_CP_U_14_doble_extension_se_detecta() {
        // Dado: un truco clásico. Windows oculta la última extensión y el usuario ve «factura.pdf».
        Message mensaje = correo("pagos@empresaabc.com", "Factura",
                adjunto("factura.pdf.exe", "application/octet-stream"));

        AttachmentMetadata archivo = parser.parse(mensaje).attachments().get(0);

        // Entonces: se registra la extensión real, la última, que es la que el Risk Score evalúa.
        assertAll(
                () -> assertEquals("factura.pdf.exe", archivo.name()),
                () -> assertEquals("exe", archivo.extension(), "la extensión real es la última: exe"));
    }

    @Test
    @DisplayName("HU04-CP-U-15 Un enlace repetido o con punto final se registra una sola vez y limpio")
    void HU04_CP_U_15_enlaces_sin_duplicados_ni_puntuacion() {
        // Dado: el mismo enlace aparece en el texto y en el HTML, y una vez seguido de un punto.
        Message mensaje = correo("pagos@empresaabc.com", "Pago",
                texto("text/plain", "Pague aquí: https://pago.ejemplo.com/factura.", StandardCharsets.UTF_8),
                texto("text/html", "<a href=\"https://pago.ejemplo.com/factura\">Pagar</a>", StandardCharsets.UTF_8));

        List<String> enlaces = parser.parse(mensaje).links();

        // Entonces: un solo enlace, sin el punto de la oración (si no, el Risk Score lo contaría dos veces).
        assertEquals(List.of("https://pago.ejemplo.com/factura"), enlaces);
    }

    @Test
    @DisplayName("HU04-CP-U-16 Las tildes llegan bien aunque el correo use otra codificación (ISO-8859-1)")
    void HU04_CP_U_16_tildes_con_otra_codificacion() {
        // Dado: un correo en ISO-8859-1, común en sistemas antiguos. Si se leyera como UTF-8,
        // «Facturación» se convertiría en «Facturaci�n» y las palabras clave de riesgo no coincidirían.
        Message mensaje = correo("pagos@empresaabc.com", "Aviso",
                texto("text/plain", "Facturación pendiente: actualizar cuenta bancaria", StandardCharsets.ISO_8859_1));

        String cuerpo = parser.parse(mensaje).textBody();

        assertEquals("Facturación pendiente: actualizar cuenta bancaria", cuerpo,
                "el texto se decodifica con la codificación que declara el correo");
    }
}
