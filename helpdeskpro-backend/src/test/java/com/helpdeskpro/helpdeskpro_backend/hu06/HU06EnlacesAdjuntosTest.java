package com.helpdeskpro.helpdeskpro_backend.hu06;

import com.helpdeskpro.helpdeskpro_backend.configuracion.UsuarioCriticoRepository;
import com.helpdeskpro.helpdeskpro_backend.contexto.Cliente;
import com.helpdeskpro.helpdeskpro_backend.contexto.ClienteRepository;
import com.helpdeskpro.helpdeskpro_backend.contexto.DeudorRepository;
import com.helpdeskpro.helpdeskpro_backend.evento.Archivo;
import com.helpdeskpro.helpdeskpro_backend.evento.Enlace;
import com.helpdeskpro.helpdeskpro_backend.evento.Evento;
import com.helpdeskpro.helpdeskpro_backend.riesgo.EvaluadorRiesgoService;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.lenient;

import java.util.Arrays;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

/**
 * HU06 — Análisis de enlaces y archivos adjuntos.
 *
 * Pregunta que responde: ¿el correo trae enlaces o archivos con trampas conocidas?
 * Reglas actuales (dentro del Risk Score, factor con tope de 20 puntos):
 *
 *   Enlace con una IP en lugar de un nombre (http://185.23.10.4) ... 5
 *   Enlace con «@» o con dominio internacional (xn--) ............. 4
 *   Enlace acortado (bit.ly, tinyurl.com, t.co) .................... 3
 *   Adjunto ejecutable (.exe, .js, .bat, .scr…) ................... 10
 *   Adjunto con macros o comprimido (.xlsm, .docm, .zip, .iso…) .... 5
 *
 * En todas las pruebas el remitente es un cliente conocido, así que el puntaje refleja
 * únicamente los enlaces y los adjuntos.
 */
@ExtendWith(MockitoExtension.class)
class HU06EnlacesAdjuntosTest {

    @Mock
    private ClienteRepository clienteRepository;

    @Mock
    private DeudorRepository deudorRepository;

    @Mock
    private UsuarioCriticoRepository usuarioCriticoRepository;

    @InjectMocks
    private EvaluadorRiesgoService evaluador;

    @BeforeEach
    void remitenteConocido() {
        lenient().when(clienteRepository.findByCorreoAutorizadoIgnoreCase("pagos@empresaabc.com"))
                .thenReturn(Optional.of(new Cliente()));
    }

    // ---------------------------------------------------------------------
    // Ayudas
    // ---------------------------------------------------------------------

    private int puntajeConEnlaces(String... urls) {
        Evento evento = correoDelCliente();
        evento.setEnlaces(Arrays.stream(urls).map(url -> {
            Enlace enlace = new Enlace();
            enlace.setUrl(url);
            return enlace;
        }).toList());
        return evaluador.evaluarRiesgo(evento);
    }

    private int puntajeConAdjuntos(String... extensiones) {
        Evento evento = correoDelCliente();
        evento.setArchivos(Arrays.stream(extensiones).map(extension -> {
            Archivo archivo = new Archivo();
            archivo.setNombre("documento" + (extension == null ? "" : "." + extension));
            archivo.setExtension(extension);
            return archivo;
        }).toList());
        return evaluador.evaluarRiesgo(evento);
    }

    private static Evento correoDelCliente() {
        Evento evento = new Evento();
        evento.setCorreoRemitente("pagos@empresaabc.com");
        evento.setAsunto("Documentos");
        evento.setEnlaces(List.of());
        evento.setArchivos(List.of());
        return evento;
    }

    // ---------------------------------------------------------------------
    // Enlaces
    // ---------------------------------------------------------------------

    @Test
    @DisplayName("HU06-CP-U-01 Un enlace a una IP en vez de a un sitio con nombre suma riesgo")
    void HU06_CP_U_01_enlace_con_ip_directa() {
        // Las empresas reales usan nombres (empresaabc.com). Un servidor improvisado de phishing
        // muchas veces solo tiene una IP.
        assertEquals(5, puntajeConEnlaces("http://185.23.10.4/factura.pdf"));
    }

    @Test
    @DisplayName("HU06-CP-U-02 El truco de la arroba: www.bcp.com.pe@sitio-falso.com lleva al sitio falso")
    void HU06_CP_U_02_enlace_con_arroba_enganosa() {
        // El navegador ignora todo lo que está antes de «@»: este enlace parece del BCP,
        // pero en realidad abre sitio-falso.com.
        assertEquals(4, puntajeConEnlaces("https://www.bcp.com.pe@sitio-falso.com/login"));
    }

    @Test
    @DisplayName("HU06-CP-U-03 Un dominio con letras de otro alfabeto (xn--) suma riesgo")
    void HU06_CP_U_03_dominio_internacional_homografo() {
        // «bсp.com» con una «с» cirílica se ve idéntico a «bcp.com». Por dentro el navegador
        // lo escribe como xn--… (punycode), y eso es lo que delata la imitación.
        assertEquals(4, puntajeConEnlaces("https://xn--bp-jmc.com/acceso"));
    }

    @Test
    @DisplayName("HU06-CP-U-04 Un enlace acortado (bit.ly) suma riesgo porque oculta el destino")
    void HU06_CP_U_04_enlace_acortado() {
        assertEquals(3, puntajeConEnlaces("https://bit.ly/3factura"));
    }

    // ---------------------------------------------------------------------
    // Adjuntos
    // ---------------------------------------------------------------------

    @Test
    @DisplayName("HU06-CP-U-05 Un Excel con macros (.xlsm) suma riesgo: puede ejecutar código al abrirlo")
    void HU06_CP_U_05_excel_con_macros() {
        // En factoring se intercambian muchos Excel. Uno con macros puede instalar malware.
        assertEquals(5, puntajeConAdjuntos("xlsm"));
    }

    @Test
    @DisplayName("HU06-CP-U-06 La extensión se reconoce aunque venga en mayúsculas o con punto (.EXE)")
    void HU06_CP_U_06_extension_en_mayusculas_o_con_punto() {
        // «.EXE» y «exe» son lo mismo para Windows: la regla no se puede saltar cambiando mayúsculas.
        assertEquals(10, puntajeConAdjuntos(".EXE"));
    }

    @Test
    @DisplayName("HU06-CP-U-07 Un adjunto sin extensión no se trata como peligroso por suposición")
    void HU06_CP_U_07_adjunto_sin_extension_no_se_asume() {
        // La especificación pide registrar el dato disponible sin asumir el tipo.
        assertEquals(0, puntajeConAdjuntos((String) null));
    }

    @Test
    @DisplayName("HU06-CP-U-08 Varios ejecutables juntos no pasan del tope de 20 puntos del factor")
    void HU06_CP_U_08_varios_adjuntos_respetan_el_tope() {
        // 3 ejecutables sumarían 30, pero el factor de enlaces y adjuntos tiene un tope de 20,
        // para que un solo factor no domine todo el Risk Score.
        assertEquals(20, puntajeConAdjuntos("exe", "js", "bat"));
    }
}
