package com.helpdeskpro.helpdeskpro_backend.hu07;

import com.helpdeskpro.helpdeskpro_backend.configuracion.Moneda;
import com.helpdeskpro.helpdeskpro_backend.contexto.Cliente;
import com.helpdeskpro.helpdeskpro_backend.contexto.ClienteDeudor;
import com.helpdeskpro.helpdeskpro_backend.contexto.ClienteDeudorRepository;
import com.helpdeskpro.helpdeskpro_backend.contexto.ClienteRepository;
import com.helpdeskpro.helpdeskpro_backend.contexto.Deudor;
import com.helpdeskpro.helpdeskpro_backend.contexto.DeudorRepository;
import com.helpdeskpro.helpdeskpro_backend.correlacion.ConfianzaCorrelacion;
import com.helpdeskpro.helpdeskpro_backend.correlacion.Correlacion;
import com.helpdeskpro.helpdeskpro_backend.correlacion.CorrelacionRepository;
import com.helpdeskpro.helpdeskpro_backend.correlacion.CorrelacionResponse;
import com.helpdeskpro.helpdeskpro_backend.correlacion.CorrelacionService;
import com.helpdeskpro.helpdeskpro_backend.correlacion.EstadoCorrelacion;
import com.helpdeskpro.helpdeskpro_backend.evento.Evento;

import static org.junit.jupiter.api.Assertions.assertAll;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

import java.math.BigDecimal;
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
 * HU07 — Correlación con el contexto factoring.
 *
 * Pregunta que responde: ¿de qué cliente habla este correo? Con esa respuesta se calcula el
 * impacto financiero y se detectan inconsistencias (por ejemplo, «dice ser ABC pero no escribe desde ABC»).
 *
 * La evidencia no vale lo mismo:
 *   Fuerte ... correo autorizado exacto, RUC del cliente, RUC de un deudor relacionado.
 *   Débil .... solo el dominio, solo la razón social mencionada en el texto.
 *
 * Resultado:
 *   CORRELACIONADO .... un único cliente con evidencia fuerte (confianza ALTA).
 *   PARCIAL ........... un único cliente, solo con evidencia débil (confianza BAJA o MEDIA).
 *   AMBIGUO ........... varios clientes posibles: no se elige ninguno.
 *   SIN_CORRELACION ... ningún cliente.
 *
 * Contexto simulado (sin base de datos):
 *   Clientes: Comercial ABC (pagos@empresaabc.com, RUC 20123456789) e Inversiones XYZ (inversionesxyz.com).
 *   Deudor:   Distribuidora Norte (RUC 20555666777), que le debe facturas a Comercial ABC.
 */
@ExtendWith(MockitoExtension.class)
class HU07CorrelacionTest {

    @Mock
    private ClienteRepository clienteRepository;

    @Mock
    private ClienteDeudorRepository clienteDeudorRepository;

    @Mock
    private DeudorRepository deudorRepository;

    @Mock
    private CorrelacionRepository correlacionRepository;

    @InjectMocks
    private CorrelacionService correlacion;

    private Cliente comercialAbc;
    private Cliente inversionesXyz;
    private Deudor distribuidoraNorte;

    @BeforeEach
    void contextoFactoring() {
        comercialAbc = new Cliente();
        comercialAbc.setId(1L);
        comercialAbc.setRazonSocial("Comercial ABC");
        comercialAbc.setRuc("20123456789");
        comercialAbc.setCorreoAutorizado("pagos@empresaabc.com");
        comercialAbc.setDominioAutorizado("empresaabc.com");
        comercialAbc.setMontoMaximo(new BigDecimal("40000"));
        comercialAbc.setMoneda(Moneda.builder().nombre("PEN").build());
        comercialAbc.setActivo(true);

        inversionesXyz = new Cliente();
        inversionesXyz.setId(2L);
        inversionesXyz.setRazonSocial("Inversiones XYZ");
        inversionesXyz.setRuc("20987654321");
        inversionesXyz.setDominioAutorizado("inversionesxyz.com");
        inversionesXyz.setActivo(true);

        distribuidoraNorte = new Deudor();
        distribuidoraNorte.setId(10L);
        distribuidoraNorte.setRazonSocial("Distribuidora Norte");
        distribuidoraNorte.setRuc("20555666777");
        distribuidoraNorte.setActivo(true);

        ClienteDeudor relacion = new ClienteDeudor();
        relacion.setCliente(comercialAbc);
        relacion.setDeudor(distribuidoraNorte);

        lenient().when(clienteRepository.findAll()).thenReturn(List.of(comercialAbc, inversionesXyz));
        lenient().when(deudorRepository.findAll()).thenReturn(List.of(distribuidoraNorte));
        lenient().when(clienteDeudorRepository.findAll()).thenReturn(List.of(relacion));
        lenient().when(correlacionRepository.findByEvento_Id(any())).thenReturn(Optional.empty());
        lenient().when(correlacionRepository.save(any(Correlacion.class))).thenAnswer(i -> i.getArgument(0));
    }

    private CorrelacionResponse correlacionarCorreo(String remitente, String asunto, String cuerpo) {
        Evento evento = new Evento();
        evento.setId(100L);
        evento.setCorreoRemitente(remitente);
        evento.setAsunto(asunto);
        evento.setContenidoTexto(cuerpo);
        return correlacion.correlacionar(evento);
    }

    // ---------------------------------------------------------------------
    // Pruebas
    // ---------------------------------------------------------------------

    @Test
    @DisplayName("HU07-CP-U-01 El correo autorizado de un cliente lo identifica con confianza alta")
    void HU07_CP_U_01_correo_autorizado_identifica_al_cliente() {
        CorrelacionResponse r = correlacionarCorreo("pagos@empresaabc.com", "Factura de noviembre", "Adjuntamos la factura.");

        assertAll(
                () -> assertEquals(EstadoCorrelacion.CORRELACIONADO, r.estado()),
                () -> assertEquals(ConfianzaCorrelacion.ALTA, r.nivelConfianza()),
                () -> assertEquals("Comercial ABC", r.clienteRazonSocial()),
                () -> assertEquals(Boolean.TRUE, r.coincidencia().correo(), "el remitente es el autorizado"));
    }

    @Test
    @DisplayName("HU07-CP-U-02 Suplantación: el correo cita el RUC de ABC, pero no viene de ABC, y se marca la inconsistencia")
    void HU07_CP_U_02_suplantacion_con_ruc_se_detecta_como_inconsistencia() {
        // Dado: un estafador escribe desde su propio dominio y menciona el RUC del cliente para parecer legítimo.
        CorrelacionResponse r = correlacionarCorreo("tesoreria@abc-pagos.com",
                "Actualización de datos", "Somos Comercial ABC, RUC 20123456789. Favor actualizar la cuenta.");

        // Entonces: se sabe de qué cliente habla (para calcular el impacto), pero queda en evidencia
        // que ni el correo ni el dominio son los autorizados. Esa inconsistencia es la alerta.
        assertAll(
                () -> assertEquals(EstadoCorrelacion.CORRELACIONADO, r.estado()),
                () -> assertEquals("Comercial ABC", r.clienteRazonSocial()),
                () -> assertEquals(Boolean.TRUE, r.coincidencia().ruc(), "el RUC citado es el del cliente"),
                () -> assertEquals(Boolean.FALSE, r.coincidencia().correo(), "pero el remitente NO es el autorizado"),
                () -> assertEquals(Boolean.FALSE, r.coincidencia().dominio(), "y el dominio tampoco"));
    }

    @Test
    @DisplayName("HU07-CP-U-03 El RUC se reconoce aunque venga escrito con puntos (20.123.456.789)")
    void HU07_CP_U_03_ruc_con_puntos_se_reconoce() {
        CorrelacionResponse r = correlacionarCorreo("contacto@otro.com", "Consulta", "RUC: 20.123.456.789");

        assertAll(
                () -> assertEquals(EstadoCorrelacion.CORRELACIONADO, r.estado()),
                () -> assertEquals("Comercial ABC", r.clienteRazonSocial()));
    }

    @Test
    @DisplayName("HU07-CP-U-04 Solo el dominio es evidencia débil: correlación parcial con confianza baja")
    void HU07_CP_U_04_solo_dominio_es_correlacion_parcial() {
        // Otra persona de Inversiones XYZ, sin RUC ni correo registrado.
        CorrelacionResponse r = correlacionarCorreo("asistente@inversionesxyz.com", "Consulta", "Buenos días.");

        assertAll(
                () -> assertEquals(EstadoCorrelacion.PARCIAL, r.estado()),
                () -> assertEquals(ConfianzaCorrelacion.BAJA, r.nivelConfianza()),
                () -> assertEquals("Inversiones XYZ", r.clienteRazonSocial()));
    }

    @Test
    @DisplayName("HU07-CP-U-05 Si el correo menciona a dos clientes, no se adivina: queda ambiguo")
    void HU07_CP_U_05_dos_clientes_posibles_quedan_ambiguos() {
        // Dado: el texto nombra a Comercial ABC y a Inversiones XYZ, sin evidencia fuerte de ninguno.
        CorrelacionResponse r = correlacionarCorreo("contacto@otro.com", "Operación conjunta",
                "Coordinamos con Comercial ABC e Inversiones XYZ el pago.");

        // Entonces: no se elige a ninguno. Elegir mal calcularía el impacto sobre el cliente equivocado.
        assertAll(
                () -> assertEquals(EstadoCorrelacion.AMBIGUO, r.estado()),
                () -> assertEquals(ConfianzaCorrelacion.NO_DETERMINADA, r.nivelConfianza()),
                () -> assertNull(r.clienteId(), "en un caso ambiguo no se asigna cliente"));
    }

    @Test
    @DisplayName("HU07-CP-U-06 Un correo sin ningún dato del contexto queda sin correlación")
    void HU07_CP_U_06_sin_datos_del_contexto_no_correlaciona() {
        CorrelacionResponse r = correlacionarCorreo("promo@tienda.com", "Ofertas de diciembre", "Descuentos en tecnología.");

        assertAll(
                () -> assertEquals(EstadoCorrelacion.SIN_CORRELACION, r.estado()),
                () -> assertNull(r.clienteId()));
    }

    @Test
    @DisplayName("HU07-CP-U-07 Un cliente inactivo no se usa para correlacionar")
    void HU07_CP_U_07_cliente_inactivo_no_se_correlaciona() {
        comercialAbc.setActivo(false);

        CorrelacionResponse r = correlacionarCorreo("pagos@empresaabc.com", "Factura", "Adjunto la factura.");

        assertEquals(EstadoCorrelacion.SIN_CORRELACION, r.estado(),
                "aunque el correo sea el autorizado, un cliente inactivo no es contexto válido");
    }

    @Test
    @DisplayName("HU07-CP-U-08 El RUC de un deudor lleva al cliente al que le debe")
    void HU07_CP_U_08_ruc_del_deudor_identifica_al_cliente_relacionado() {
        // En factoring, el deudor es quien paga las facturas del cliente. Si el correo cita al deudor,
        // la operación en juego es la de su cliente.
        CorrelacionResponse r = correlacionarCorreo("contacto@otro.com", "Pago de facturas",
                "Distribuidora Norte, RUC 20555666777, confirma el pago.");

        assertAll(
                () -> assertEquals(EstadoCorrelacion.CORRELACIONADO, r.estado()),
                () -> assertEquals("Comercial ABC", r.clienteRazonSocial(), "el cliente se deduce por la relación"),
                () -> assertEquals("Distribuidora Norte", r.deudorRazonSocial()),
                () -> assertEquals(Boolean.TRUE, r.coincidencia().clienteDeudor(), "la relación cliente-deudor existe"));
    }

    @Test
    @DisplayName("HU07-CP-U-09 Un monto mayor al habitual del cliente se marca como desviación")
    void HU07_CP_U_09_monto_fuera_de_lo_habitual() {
        // Comercial ABC opera hasta S/ 40,000. El correo pide S/ 150,000.
        CorrelacionResponse r = correlacionarCorreo("pagos@empresaabc.com", "Pago urgente",
                "Favor transferir S/ 150,000.00 hoy.");

        assertAll(
                () -> assertEquals(Boolean.FALSE, r.coincidencia().monto(), "150,000 supera el máximo habitual de 40,000"),
                () -> assertEquals(Boolean.TRUE, r.coincidencia().moneda(), "la moneda (PEN) sí coincide"));
    }

    @Test
    @DisplayName("HU07-CP-U-10 Correlacionar dos veces el mismo evento no crea un segundo resultado")
    void HU07_CP_U_10_correlacionar_de_nuevo_no_duplica() {
        // Gmail llama a la correlación dos veces por correo (desde guardarEvento y desde persist).
        // Debe ser inofensivo: se devuelve la correlación que ya existe.
        Correlacion existente = Correlacion.builder()
                .estado(EstadoCorrelacion.CORRELACIONADO)
                .cliente(comercialAbc)
                .coincidencia(new com.helpdeskpro.helpdeskpro_backend.correlacion.Coincidencia())
                .build();
        lenient().when(correlacionRepository.findByEvento_Id(100L)).thenReturn(Optional.of(existente));

        CorrelacionResponse r = correlacionarCorreo("pagos@empresaabc.com", "Factura", "Adjunto.");

        assertAll(
                () -> assertEquals("Comercial ABC", r.clienteRazonSocial()),
                () -> verify(correlacionRepository, never()).save(any()),
                () -> assertFalse(r.estado() == null));
    }
}
