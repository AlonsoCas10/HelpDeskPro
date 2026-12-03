package com.helpdeskpro.helpdeskpro_backend.hu05;

import com.helpdeskpro.helpdeskpro_backend.configuracion.UsuarioCriticoRepository;
import com.helpdeskpro.helpdeskpro_backend.contexto.Cliente;
import com.helpdeskpro.helpdeskpro_backend.contexto.ClienteRepository;
import com.helpdeskpro.helpdeskpro_backend.contexto.Deudor;
import com.helpdeskpro.helpdeskpro_backend.contexto.DeudorRepository;
import com.helpdeskpro.helpdeskpro_backend.evento.Evento;
import com.helpdeskpro.helpdeskpro_backend.riesgo.EvaluadorRiesgoService;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.lenient;

import java.util.Optional;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

/**
 * HU05 — Análisis de remitente y dominio.
 *
 * Pregunta que responde: ¿el correo viene de alguien que la empresa conoce?
 * Se compara el correo y el dominio del remitente con los autorizados para cada cliente y deudor
 * (los que se cargan desde el Excel del Data Helper).
 *
 * Hoy esta regla vive dentro del Risk Score (EvaluadorRiesgoService) y suma en dos factores:
 *   - Remitente no autorizado ............. 12 puntos
 *   - No pertenece al contexto factoring ... 15 puntos
 * Por eso un remitente DESCONOCIDO suma 27 y uno CONOCIDO suma 0.
 *
 * Las pruebas solo usan asunto y cuerpo neutros, para que el puntaje refleje únicamente al remitente.
 */
@ExtendWith(MockitoExtension.class)
class HU05RemitenteDominioTest {

    /** Puntaje de un remitente que no es cliente ni deudor: 12 (remitente) + 15 (contexto). */
    private static final int DESCONOCIDO = 27;
    private static final int CONOCIDO = 0;

    @Mock
    private ClienteRepository clienteRepository;

    @Mock
    private DeudorRepository deudorRepository;

    @Mock
    private UsuarioCriticoRepository usuarioCriticoRepository;

    @InjectMocks
    private EvaluadorRiesgoService evaluador;

    // ---------------------------------------------------------------------
    // Ayudas: qué conoce la empresa y qué correo llega
    // ---------------------------------------------------------------------

    private void clienteConCorreoAutorizado(String correo) {
        lenient().when(clienteRepository.findByCorreoAutorizadoIgnoreCase(correo)).thenReturn(Optional.of(new Cliente()));
    }

    private void clienteConDominioAutorizado(String dominio) {
        lenient().when(clienteRepository.findByDominioAutorizadoIgnoreCase(dominio)).thenReturn(Optional.of(new Cliente()));
    }

    private int puntajeDe(String remitente) {
        Evento evento = new Evento();
        evento.setCorreoRemitente(remitente);
        evento.setAsunto("Consulta");
        return evaluador.evaluarRiesgo(evento);
    }

    // ---------------------------------------------------------------------
    // Pruebas
    // ---------------------------------------------------------------------

    @Test
    @DisplayName("HU05-CP-U-01 El correo autorizado de un cliente se reconoce como conocido")
    void HU05_CP_U_01_correo_autorizado_de_cliente_es_conocido() {
        // Dado: Empresa ABC tiene registrado pagos@empresaabc.com como su correo autorizado.
        clienteConCorreoAutorizado("pagos@empresaabc.com");

        // Cuando / Entonces: un correo desde esa dirección no suma riesgo por remitente.
        assertEquals(CONOCIDO, puntajeDe("Empresa ABC <pagos@empresaabc.com>"));
    }

    @Test
    @DisplayName("HU05-CP-U-02 Otra persona del mismo dominio autorizado también se reconoce")
    void HU05_CP_U_02_otro_correo_del_dominio_autorizado_es_conocido() {
        // Dado: el cliente autorizó su dominio completo (empresaabc.com), no solo una dirección.
        clienteConDominioAutorizado("empresaabc.com");

        // Entonces: cobranzas@empresaabc.com también es de confianza, aunque no esté registrado uno por uno.
        assertEquals(CONOCIDO, puntajeDe("cobranzas@empresaabc.com"));
    }

    @Test
    @DisplayName("HU05-CP-U-03 Un dominio que imita al de un cliente (empresa-abc.com) no se confunde con el real")
    void HU05_CP_U_03_dominio_imitado_no_se_confunde() {
        // Dado: el cliente real es empresaabc.com. El atacante registra empresa-abc.com, con un guion.
        // A simple vista parecen iguales; en la bandeja de entrada casi nadie lo nota.
        clienteConDominioAutorizado("empresaabc.com");

        // Entonces: el sistema no se deja engañar y lo trata como desconocido.
        assertEquals(DESCONOCIDO, puntajeDe("Empresa ABC <pagos@empresa-abc.com>"),
                "empresa-abc.com no es empresaabc.com: debe sumar riesgo de remitente desconocido");
    }

    @Test
    @DisplayName("HU05-CP-U-04 Un subdominio del cliente (pagos.empresaabc.com) se reconoce como del cliente")
    void HU05_CP_U_04_subdominio_del_cliente_es_conocido() {
        // Dado: el cliente autorizó empresaabc.com y su área de pagos usa pagos.empresaabc.com.
        // Un subdominio solo lo puede crear el dueño del dominio: es el mismo cliente.
        clienteConDominioAutorizado("empresaabc.com");

        // Entonces: no debería sumar riesgo. Si suma, cada correo de esa área es un falso positivo.
        assertEquals(CONOCIDO, puntajeDe("tesoreria@pagos.empresaabc.com"),
                "un subdominio de un dominio autorizado pertenece al mismo cliente");
    }

    @Test
    @DisplayName("HU05-CP-U-05 Un dominio de correo público (gmail.com) no autoriza a todos sus usuarios")
    void HU05_CP_U_05_dominio_publico_no_autoriza_a_cualquiera() {
        // Dado: un cliente pequeño usa Gmail y alguien cargó «gmail.com» como su dominio autorizado.
        clienteConDominioAutorizado("gmail.com");

        // Cuando: escribe un desconocido que también usa Gmail.
        // Entonces: no debería pasar como cliente. Con gmail.com como dominio autorizado,
        // cualquiera de los millones de usuarios de Gmail quedaría "de confianza".
        assertEquals(DESCONOCIDO, puntajeDe("Empresa ABC <empresa.abc.pagos@gmail.com>"),
                "un dominio público no debe servir como dominio autorizado: solo el correo exacto");
    }

    @Test
    @DisplayName("HU05-CP-U-06 Las mayúsculas no cambian el resultado (PAGOS@EmpresaABC.COM)")
    void HU05_CP_U_06_mayusculas_no_cambian_el_resultado() {
        // Los correos no distinguen mayúsculas: PAGOS@EmpresaABC.COM es la misma dirección.
        clienteConCorreoAutorizado("pagos@empresaabc.com");

        assertEquals(CONOCIDO, puntajeDe("PAGOS@EmpresaABC.COM"));
    }

    @Test
    @DisplayName("HU05-CP-U-07 Un remitente sin dirección interpretable no rompe el análisis")
    void HU05_CP_U_07_remitente_sin_direccion_no_rompe_el_analisis() {
        // Dado: el remitente llega solo con un nombre, sin dirección de correo.
        int puntos = puntajeDe("Empresa ABC");

        // Entonces: no lanza errores y, como no se puede verificar, aplica el máximo de ambos factores.
        assertEquals(45, puntos, "sin dirección se aplica el máximo de remitente (20) y de contexto (25)");
    }

    @Test
    @DisplayName("HU05-CP-U-08 El correo autorizado de un deudor también se reconoce")
    void HU05_CP_U_08_correo_autorizado_de_deudor_es_conocido() {
        // En factoring también escriben los deudores (quienes pagan las facturas).
        lenient().when(deudorRepository.findByCorreoAutorizadoIgnoreCase("tesoreria@deudorxyz.com"))
                .thenReturn(Optional.of(new Deudor()));

        assertEquals(CONOCIDO, puntajeDe("tesoreria@deudorxyz.com"));
    }
}
