package com.helpdeskpro.helpdeskpro_backend.hu08;

import com.helpdeskpro.helpdeskpro_backend.configuracion.UsuarioCritico;
import com.helpdeskpro.helpdeskpro_backend.configuracion.UsuarioCriticoRepository;
import com.helpdeskpro.helpdeskpro_backend.contexto.Cliente;
import com.helpdeskpro.helpdeskpro_backend.contexto.ClienteRepository;
import com.helpdeskpro.helpdeskpro_backend.contexto.DeudorRepository;
import com.helpdeskpro.helpdeskpro_backend.evento.Archivo;
import com.helpdeskpro.helpdeskpro_backend.evento.Enlace;
import com.helpdeskpro.helpdeskpro_backend.evento.Evento;
import com.helpdeskpro.helpdeskpro_backend.riesgo.EvaluadorRiesgoService;

import static org.junit.jupiter.api.Assertions.assertAll;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

/**
 * HU08 — Cálculo del Risk Score.
 *
 * El Risk Score (0 a 100) suma cinco factores, cada uno con un tope:
 *
 *   Remitente y dominio ........ hasta 20  (12 si el remitente no es cliente ni deudor)
 *   Enlaces y adjuntos ......... hasta 20  (10 por adjunto ejecutable, 3 por acortador…)
 *   Contenido del correo ....... hasta 20  (7 por cambio de cuenta o credenciales, 4 por urgencia…)
 *   Contexto factoring ......... hasta 25  (15 si no pertenece a ningún cliente ni deudor)
 *   Criticidad del destinatario  hasta 15  (15 si va a un usuario crítico)
 *
 * Las pruebas no usan la base de datos: los repositorios son simulados (Mockito).
 * Por defecto un repositorio simulado "no encuentra nada", es decir, el remitente es desconocido.
 */
@ExtendWith(MockitoExtension.class)
class HU08EvaluadorRiesgoTest {

    private static final String CLIENTE_CONOCIDO = "pagos@empresaabc.com";

    @Mock
    private ClienteRepository clienteRepository;

    @Mock
    private DeudorRepository deudorRepository;

    @Mock
    private UsuarioCriticoRepository usuarioCriticoRepository;

    @InjectMocks
    private EvaluadorRiesgoService evaluadorRiesgoService;

    // ---------------------------------------------------------------------
    // Ayudas para armar los escenarios
    // ---------------------------------------------------------------------

    /** Un correo de un cliente registrado: los factores de remitente y de contexto suman 0. */
    private Evento correoDeClienteConocido() {
        when(clienteRepository.findByCorreoAutorizadoIgnoreCase(CLIENTE_CONOCIDO))
                .thenReturn(Optional.of(new Cliente()));
        Evento evento = new Evento();
        evento.setCorreoRemitente("Empresa ABC <" + CLIENTE_CONOCIDO + ">");
        return evento;
    }

    private static Enlace enlace(String url) {
        Enlace enlace = new Enlace();
        enlace.setUrl(url);
        return enlace;
    }

    private static Archivo adjunto(String nombre, String extension) {
        Archivo archivo = new Archivo();
        archivo.setNombre(nombre);
        archivo.setExtension(extension);
        return archivo;
    }

    // ---------------------------------------------------------------------
    // Pruebas
    // ---------------------------------------------------------------------

    @Test
    @DisplayName("HU08-CP-U-01 Un correo normal de un cliente conocido tiene riesgo bajo")
    void HU08_CP_U_01_correo_normal_de_cliente_conocido_es_riesgo_bajo() {
        // Dado: un cliente registrado envía su factura del mes, sin enlaces ni adjuntos.
        Evento evento = correoDeClienteConocido();
        evento.setAsunto("Factura de noviembre");
        evento.setContenidoTexto("Adjuntamos el detalle de la factura del mes. Saludos.");

        // Cuando: se calcula el Risk Score.
        int puntos = evaluadorRiesgoService.evaluarRiesgo(evento);

        // Entonces: no hay ninguna señal de riesgo.
        assertAll(
                () -> assertEquals(0, puntos, "un correo rutinario de un cliente conocido no suma puntos"),
                () -> assertTrue(puntos < 25, "debe quedar en nivel Bajo (menos de 25)"));
    }

    @Test
    @DisplayName("HU08-CP-U-02 Un remitente desconocido suma riesgo por remitente y por contexto")
    void HU08_CP_U_02_remitente_desconocido_suma_riesgo() {
        // Dado: escribe alguien que no es cliente ni deudor de la empresa.
        Evento evento = new Evento();
        evento.setCorreoRemitente("contacto@desconocido.com");
        evento.setAsunto("Factura pendiente");

        int puntos = evaluadorRiesgoService.evaluarRiesgo(evento);

        // Entonces: 12 (remitente no autorizado) + 15 (no pertenece al contexto factoring) = 27 → nivel Medio.
        assertEquals(27, puntos, "un remitente desconocido suma 12 por remitente y 15 por contexto");
    }

    @Test
    @DisplayName("HU08-CP-U-03 Un adjunto ejecutable (.exe) suma riesgo aunque venga de un cliente")
    void HU08_CP_U_03_adjunto_ejecutable_suma_riesgo() {
        // Dado: un cliente conocido envía una "factura" que en realidad es un programa.
        Evento evento = correoDeClienteConocido();
        evento.setAsunto("Factura de noviembre");
        evento.setArchivos(List.of(adjunto("factura_noviembre.exe", "exe")));

        int puntos = evaluadorRiesgoService.evaluarRiesgo(evento);

        // Entonces: un ejecutable es una señal clara de malware, aunque el remitente sea conocido.
        assertEquals(10, puntos, "un adjunto .exe suma 10 puntos");
    }

    @Test
    @DisplayName("HU08-CP-U-04 Un correo que pide credenciales suma riesgo (phishing)")
    void HU08_CP_U_04_pedir_credenciales_suma_riesgo() {
        // Dado: el correo pide "confirmar credenciales", el gancho típico del phishing.
        Evento evento = correoDeClienteConocido();
        evento.setAsunto("Confirme sus credenciales para seguir operando");

        int puntos = evaluadorRiesgoService.evaluarRiesgo(evento);

        assertEquals(7, puntos, "pedir credenciales suma 7 puntos de contenido");
    }

    @Test
    @DisplayName("HU08-CP-U-05 El peor caso posible da exactamente 100, nunca más")
    void HU08_CP_U_05_peor_caso_se_limita_a_100() {
        // Dado: un correo SIN remitente identificable, con ejecutables, que pide cambiar
        // la cuenta bancaria con urgencia y credenciales, dirigido a un usuario crítico.
        when(usuarioCriticoRepository.findByCorreoIgnoreCase("gerente@factoring.pe"))
                .thenReturn(Optional.of(new UsuarioCritico()));
        Evento evento = new Evento();
        evento.setDestinatario("gerente@factoring.pe");
        evento.setAsunto("URGENTE: transferencia urgente y nuevo CCI");
        evento.setContenidoTexto("Envíe sus credenciales hoy mismo.");
        evento.setArchivos(List.of(adjunto("pago.exe", "exe"), adjunto("orden.js", "js")));

        int puntos = evaluadorRiesgoService.evaluarRiesgo(evento);

        // Entonces: cada factor llega a su tope (20 + 20 + 20 + 25 + 15) y el total es 100.
        assertEquals(100, puntos, "con todos los factores al máximo el Risk Score es 100");
    }

    @Test
    @DisplayName("HU08-CP-U-06 El cálculo no se rompe con el remitente ausente")
    void HU08_CP_U_06_remitente_ausente_no_rompe_el_calculo() {
        Evento evento = new Evento();

        int puntos = evaluadorRiesgoService.evaluarRiesgo(evento);

        assertAll(
                () -> assertEquals(45, puntos, "con remitente ausente suma el máximo de remitente (20) y de contexto (25)"),
                () -> assertTrue(puntos <= 100, "el Risk Score nunca supera 100"));
    }

    @Test
    @DisplayName("HU08-CP-U-09 Un correo dirigido a un usuario crítico suma 15 puntos")
    void HU08_CP_U_09_destinatario_usuario_critico_suma_riesgo() {
        // Dado: el correo va a la gerente de finanzas, registrada como usuaria crítica.
        when(usuarioCriticoRepository.findByCorreoIgnoreCase("finanzas@factoring.pe"))
                .thenReturn(Optional.of(new UsuarioCritico()));
        Evento evento = correoDeClienteConocido();
        evento.setDestinatario("Gerencia de Finanzas <finanzas@factoring.pe>");
        evento.setAsunto("Factura de noviembre");

        int puntos = evaluadorRiesgoService.evaluarRiesgo(evento);

        // Entonces: comprometer a quien aprueba pagos tiene más impacto.
        assertEquals(15, puntos, "un destinatario crítico suma 15 puntos");
    }

    @Test
    @DisplayName("HU08-CP-U-10 Fraude de factura: un cliente conocido pide cambiar la cuenta bancaria con urgencia")
    void HU08_CP_U_10_fraude_de_factura_cambio_de_cuenta_urgente() {
        // Dado: el escenario más peligroso del factoring (BEC). El correo viene de un cliente
        // conocido —quizá con la cuenta comprometida— y pide pagar a otra cuenta, ya.
        Evento evento = correoDeClienteConocido();
        evento.setAsunto("URGENTE: cambio de cuenta bancaria para el pago de facturas");

        int puntos = evaluadorRiesgoService.evaluarRiesgo(evento);

        // Entonces: aunque el remitente sea de confianza, el contenido delata el riesgo.
        assertEquals(11, puntos, "cambio de cuenta (7) + urgencia (4) = 11, aunque el remitente sea conocido");
    }

    @Test
    @DisplayName("HU08-CP-U-11 Un enlace legítimo (microsoft.com) no debe contarse como enlace acortado")
    void HU08_CP_U_11_enlace_legitimo_no_es_acortador() {
        // Dado: un cliente conocido comparte un enlace a un sitio legítimo.
        // Ojo: "microsoft.com" contiene el texto "t.co" (microsof-t.co-m), que es un acortador.
        Evento evento = correoDeClienteConocido();
        evento.setAsunto("Documentación del portal");
        evento.setEnlaces(List.of(enlace("https://www.microsoft.com/es-pe")));

        int puntos = evaluadorRiesgoService.evaluarRiesgo(evento);

        // Entonces: no debería sumar nada. Si suma, el sistema genera falsos positivos.
        assertEquals(0, puntos, "un enlace a microsoft.com no es un acortador: no debe sumar puntos");
    }
}
