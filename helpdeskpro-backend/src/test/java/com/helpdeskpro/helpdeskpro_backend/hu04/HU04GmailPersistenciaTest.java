package com.helpdeskpro.helpdeskpro_backend.hu04;

import com.helpdeskpro.helpdeskpro_backend.correlacion.CorrelacionService;
import com.helpdeskpro.helpdeskpro_backend.evento.Archivo;
import com.helpdeskpro.helpdeskpro_backend.evento.Evento;
import com.helpdeskpro.helpdeskpro_backend.evento.EventoRepository;
import com.helpdeskpro.helpdeskpro_backend.evento.EventoService;
import com.helpdeskpro.helpdeskpro_backend.gmail.AttachmentMetadata;
import com.helpdeskpro.helpdeskpro_backend.gmail.GoogleGmailEventPersistenceService;
import com.helpdeskpro.helpdeskpro_backend.gmail.ParsedGmailMessage;

import static org.junit.jupiter.api.Assertions.assertAll;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.lang.reflect.Field;
import java.util.Arrays;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

/**
 * HU04 — Integración con Gmail: guardado de cada correo como evento de seguridad.
 *
 * Después de leer el correo, el sistema lo convierte en un Evento y lo guarda (pasando por el
 * cálculo del Risk Score). Estas pruebas verifican qué se guarda y qué NO se guarda.
 * La base de datos y los servicios vecinos son simulados (Mockito).
 */
@ExtendWith(MockitoExtension.class)
class HU04GmailPersistenciaTest {

    @Mock
    private EventoRepository eventoRepository;

    @Mock
    private EventoService eventoService;

    @Mock
    private CorrelacionService correlacionService;

    @InjectMocks
    private GoogleGmailEventPersistenceService persistencia;

    /** Un correo ya leído por el parser. */
    private static ParsedGmailMessage correoLeido(String messageId, List<String> enlaces, List<AttachmentMetadata> adjuntos) {
        return new ParsedGmailMessage(messageId, "hilo-001", "Empresa ABC <pagos@empresaabc.com>",
                "Empresa ABC", "pagos@empresaabc.com", "empresaabc.com", "operaciones@factoring.pe",
                "Factura F001-123", "Mon, 1 Dec 2026 09:15:00 -0500", List.of(), "Adjunto la factura.", "",
                enlaces, adjuntos);
    }

    /** Lo que se le entrega a EventoService para guardar. */
    private Evento eventoEnviadoAGuardar() {
        ArgumentCaptor<Evento> captor = ArgumentCaptor.forClass(Evento.class);
        verify(eventoService).guardarEvento(captor.capture());
        return captor.getValue();
    }

    @Test
    @DisplayName("HU04-CP-U-10 Un correo sin enlaces ni adjuntos se guarda igual, sin registros vacíos")
    void HU04_CP_U_10_correo_sin_enlaces_ni_adjuntos_se_guarda() {
        when(eventoRepository.findByIdGmailMessage("msg-010")).thenReturn(Optional.empty());

        persistencia.persist(correoLeido("msg-010", List.of(), List.of()));

        Evento guardado = eventoEnviadoAGuardar();
        assertAll(
                () -> assertEquals("Factura F001-123", guardado.getAsunto(), "el evento se crea con los datos disponibles"),
                () -> assertTrue(guardado.getEnlaces().isEmpty(), "no se crean enlaces vacíos"),
                () -> assertTrue(guardado.getArchivos().isEmpty(), "no se crean archivos vacíos"));
    }

    @Test
    @DisplayName("HU04-CP-U-11 Si Gmail avisa dos veces del mismo correo, no se crea un evento duplicado")
    void HU04_CP_U_11_notificacion_repetida_no_duplica_el_evento() {
        // Dado: Pub/Sub reintenta la notificación y el correo ya fue guardado antes.
        Evento yaGuardado = new Evento();
        yaGuardado.setCodigo("INC-042");
        when(eventoRepository.findByIdGmailMessage("msg-011")).thenReturn(Optional.of(yaGuardado));

        Evento resultado = persistencia.persist(correoLeido("msg-011", List.of(), List.of()));

        // Entonces: se devuelve el evento existente y no se guarda ni se correlaciona otra vez.
        assertAll(
                () -> assertSame(yaGuardado, resultado, "se reutiliza el evento existente"),
                () -> verify(eventoService, never()).guardarEvento(any()),
                () -> verify(correlacionService, never()).correlacionar(any()));
    }

    @Test
    @DisplayName("HU04-CP-U-12 De un adjunto se guarda nombre, tipo y extensión, nunca el archivo en sí")
    void HU04_CP_U_12_adjunto_sin_contenido_binario() {
        // Dado: un correo con una factura en PDF.
        when(eventoRepository.findByIdGmailMessage("msg-012")).thenReturn(Optional.empty());
        AttachmentMetadata pdf = new AttachmentMetadata("F001-123.pdf", "application/pdf", "pdf");

        persistencia.persist(correoLeido("msg-012", List.of(), List.of(pdf)));

        Archivo archivo = eventoEnviadoAGuardar().getArchivos().get(0);
        // La entidad Archivo ni siquiera tiene dónde guardar bytes: el malware nunca entra a la base.
        boolean tieneCampoBinario = Arrays.stream(Archivo.class.getDeclaredFields())
                .map(Field::getType)
                .anyMatch(tipo -> tipo == byte[].class || tipo == Byte[].class);
        assertAll(
                () -> assertEquals("F001-123.pdf", archivo.getNombre()),
                () -> assertEquals("application/pdf", archivo.getTipo()),
                () -> assertEquals("pdf", archivo.getExtension()),
                () -> assertTrue(!tieneCampoBinario, "Archivo no debe tener un campo para el contenido binario"));
    }

    @Test
    @DisplayName("HU04-CP-U-17 Un correo sin identificador de Gmail se rechaza en vez de guardarse a medias")
    void HU04_CP_U_17_correo_sin_identificador_se_rechaza() {
        // Sin messageId no se puede detectar duplicados ni volver al correo original.
        ParsedGmailMessage sinId = correoLeido(" ", List.of(), List.of());

        IllegalArgumentException error = assertThrows(IllegalArgumentException.class,
                () -> persistencia.persist(sinId));

        assertAll(
                () -> assertEquals("El mensaje Gmail no tiene messageId.", error.getMessage()),
                () -> verify(eventoService, never()).guardarEvento(any()));
    }
}
