package com.helpdeskpro.helpdeskpro_backend.hu10;

import com.helpdeskpro.helpdeskpro_backend.configuracion.ConfiguracionEmpresa;
import com.helpdeskpro.helpdeskpro_backend.configuracion.Moneda;
import com.helpdeskpro.helpdeskpro_backend.contexto.Cliente;
import com.helpdeskpro.helpdeskpro_backend.impacto.ImpactoFinancieroService;
import com.helpdeskpro.helpdeskpro_backend.impacto.ResultadoImpactoFinanciero;

import static org.junit.jupiter.api.Assertions.assertAll;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.math.BigDecimal;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

/**
 * HU10 — Estimación del impacto financiero.
 *
 * Si el correo es un fraude, ¿cuánto dinero está en juego? La especificación de impacto financiero
 * separa tres cifras que NO se suman entre sí:
 *
 *   Exposición directa ...... el monto que pide el correo (ej.: «transfiera S/ 50,000»).
 *   Volumen afectado ........ lo que se deja de operar mientras se investiga:
 *                             (volumen semanal / días operativos) × días de interrupción.
 *   Pérdida de ingresos ..... volumen afectado × comisión del factoring.
 *
 * Días de interrupción por nivel de riesgo (regla estándar): Bajo 0, Medio 0, Alto 1, Crítico 2.
 * Categoría: compara la cifra mayor con el umbral de la empresa (<25 % Bajo, <50 % Medio, <100 % Alto, ≥100 % Crítico).
 *
 * El cálculo es puro: no usa la base de datos, así que se prueba directamente.
 */
class HU10ImpactoFinancieroTest {

    private static final int RIESGO_BAJO = 10;
    private static final int RIESGO_MEDIO = 30;
    private static final int RIESGO_CRITICO = 80;

    private final ImpactoFinancieroService impacto = new ImpactoFinancieroService();

    // ---------------------------------------------------------------------
    // Ayudas
    // ---------------------------------------------------------------------

    /** El cliente del ejemplo de la especificación (§6): Comercial ABC S.A.C. */
    private static Cliente comercialAbc() {
        Cliente cliente = new Cliente();
        cliente.setRazonSocial("Comercial ABC S.A.C.");
        cliente.setRuc("20123456789");
        cliente.setActivo(true);
        cliente.setMoneda(Moneda.builder().nombre("PEN").build());
        cliente.setMontoSemanal(new BigDecimal("100000"));   // S/ 100,000 por semana
        cliente.setDiasOperativos(5);                         // opera 5 días
        cliente.setComision(new BigDecimal("0.03"));          // 3 % de comisión
        cliente.setConfiguracionEmpresa(ConfiguracionEmpresa.builder()
                .umbralMontoRelevante(new BigDecimal("50000")) // umbral de la empresa: S/ 50,000
                .build());
        return cliente;
    }

    /** Compara montos sin importar los decimales (20000 = 20000.00). */
    private static void assertMonto(String esperado, BigDecimal real, String mensaje) {
        assertTrue(real != null && new BigDecimal(esperado).compareTo(real) == 0,
                mensaje + " → esperado " + esperado + ", obtenido " + real);
    }

    // ---------------------------------------------------------------------
    // Pruebas
    // ---------------------------------------------------------------------

    @Test
    @DisplayName("HU10-CP-U-01 El sistema reproduce exactamente el ejemplo de la especificación (S/ 50,000 · 40,000 · 1,200)")
    void HU10_CP_U_01_ejemplo_completo_de_la_especificacion() {
        // Dado: el ejemplo del documento. Un correo Crítico que suplanta a Comercial ABC
        // y pide una operación de S/ 50,000.
        ResultadoImpactoFinanciero r = impacto.calcular(comercialAbc(), RIESGO_CRITICO, new BigDecimal("50000"));

        // Entonces: cada cifra coincide con la tabla del ejemplo (§6.1 y §6.2).
        assertAll(
                () -> assertTrue(r.estimable()),
                () -> assertMonto("50000", r.exposicionDirecta(), "exposición directa = monto del correo"),
                () -> assertMonto("20000", r.montoDiario(), "100,000 / 5 días"),
                () -> assertEquals(2, r.diasInterrupcion(), "Crítico = 2 días hábiles"),
                () -> assertMonto("40000", r.volumenAfectado(), "20,000 × 2 días"),
                () -> assertMonto("1200", r.perdidaIngresos(), "40,000 × 3 %"),
                () -> assertEquals("Crítico", r.categoria(), "50,000 es el 100 % del umbral"));
    }

    @Test
    @DisplayName("HU10-CP-U-02 Sin un cliente identificado no se inventa un impacto (IF-01)")
    void HU10_CP_U_02_sin_cliente_no_se_estima() {
        // Dado: la correlación no identificó a qué cliente se refiere el correo.
        ResultadoImpactoFinanciero r = impacto.calcular(null, RIESGO_CRITICO, new BigDecimal("50000"));

        // Entonces: «no estimable», sin cifras. Mostrar montos de un cliente equivocado sería peor.
        assertAll(
                () -> assertFalse(r.estimable()),
                () -> assertEquals("Impacto financiero no estimable por falta de contexto.", r.mensaje()),
                () -> assertNull(r.volumenAfectado()),
                () -> assertNull(r.perdidaIngresos()));
    }

    @Test
    @DisplayName("HU10-CP-U-03 Un cliente inactivo no tiene impacto financiero")
    void HU10_CP_U_03_cliente_inactivo_no_se_estima() {
        Cliente inactivo = comercialAbc();
        inactivo.setActivo(false);

        ResultadoImpactoFinanciero r = impacto.calcular(inactivo, RIESGO_CRITICO, new BigDecimal("50000"));

        assertAll(
                () -> assertFalse(r.estimable()),
                () -> assertEquals("Impacto financiero no estimable para un cliente inactivo.", r.mensaje()));
    }

    @Test
    @DisplayName("HU10-CP-U-04 Sin comisión se calcula el volumen afectado, pero no se inventa la pérdida (IF-06)")
    void HU10_CP_U_04_sin_comision_no_se_inventa_la_perdida() {
        Cliente sinComision = comercialAbc();
        sinComision.setComision(null);

        ResultadoImpactoFinanciero r = impacto.calcular(sinComision, RIESGO_CRITICO, null);

        assertAll(
                () -> assertMonto("40000", r.volumenAfectado(), "el volumen sí se puede calcular"),
                () -> assertNull(r.perdidaIngresos(), "sin comisión no hay pérdida de ingresos"),
                () -> assertTrue(r.advertencias().contains("Pérdida estimada de ingresos no estimable por falta de comisión.")));
    }

    @Test
    @DisplayName("HU10-CP-U-05 Si el correo no pide un monto, la exposición directa queda «no estimable»")
    void HU10_CP_U_05_correo_sin_monto() {
        // Dado: un correo de phishing que pide credenciales, sin mencionar dinero.
        ResultadoImpactoFinanciero r = impacto.calcular(comercialAbc(), RIESGO_CRITICO, null);

        // Entonces: no hay exposición directa, pero el impacto por interrupción sí existe.
        assertAll(
                () -> assertNull(r.exposicionDirecta()),
                () -> assertTrue(r.advertencias().contains("Exposición directa no estimable porque el evento no contiene un monto.")),
                () -> assertMonto("40000", r.volumenAfectado(), "la interrupción se estima igual"),
                () -> assertTrue(r.estimable()));
    }

    @Test
    @DisplayName("HU10-CP-U-06 Un evento de riesgo Medio no detiene la operación: 0 días y S/ 0 afectados")
    void HU10_CP_U_06_riesgo_medio_no_interrumpe() {
        ResultadoImpactoFinanciero r = impacto.calcular(comercialAbc(), RIESGO_MEDIO, null);

        assertAll(
                () -> assertEquals(0, r.diasInterrupcion(), "Medio = 0 días según la regla estándar"),
                () -> assertMonto("0", r.volumenAfectado(), "sin interrupción no hay volumen afectado"),
                () -> assertEquals("Regla estándar MVP", r.fuentes().get("diasInterrupcion"),
                        "se indica que los días salen de un supuesto, no de un dato real (IF-05, IF-09)"));
    }

    @Test
    @DisplayName("HU10-CP-U-07 Un monto negativo en el correo se rechaza")
    void HU10_CP_U_07_monto_negativo_se_rechaza() {
        IllegalArgumentException error = assertThrows(IllegalArgumentException.class,
                () -> impacto.calcular(comercialAbc(), RIESGO_CRITICO, new BigDecimal("-500")));

        assertEquals("El monto directo no puede ser negativo.", error.getMessage());
    }

    @Test
    @DisplayName("HU10-CP-U-08 La categoría respeta los bordes exactos del umbral (25 %, 50 %, 100 %)")
    void HU10_CP_U_08_categoria_en_los_bordes_del_umbral() {
        // Con un umbral de S/ 50,000: 25 % = 12,500 · 50 % = 25,000 · 100 % = 50,000.
        // Se usa riesgo Bajo (0 días) para que solo cuente el monto del correo.
        assertAll(
                () -> assertEquals("Bajo", categoria("12499.99"), "justo debajo del 25 %"),
                () -> assertEquals("Medio", categoria("12500"), "«desde 25 %» incluye el borde"),
                () -> assertEquals("Alto", categoria("25000"), "«desde 50 %» incluye el borde"),
                () -> assertEquals("Alto", categoria("49999.99"), "justo debajo del 100 %"),
                () -> assertEquals("Crítico", categoria("50000"), "«igual o superior al 100 %»"));
    }

    private String categoria(String montoCorreo) {
        return impacto.calcular(comercialAbc(), RIESGO_BAJO, new BigDecimal(montoCorreo)).categoria();
    }

    @Test
    @DisplayName("HU10-CP-U-09 Un evento de riesgo Bajo no interrumpe la operación aunque el cliente tenga días de interrupción cargados")
    void HU10_CP_U_09_riesgo_bajo_no_usa_dias_del_cliente() {
        // Dado: el Data Helper del cliente dice «3 días de interrupción», pensado para incidentes graves.
        Cliente conDias = comercialAbc();
        conDias.setTiempoInterrupcion(3);

        // Cuando: llega un evento de riesgo Bajo.
        ResultadoImpactoFinanciero r = impacto.calcular(conDias, RIESGO_BAJO, null);

        // Entonces: según la especificación (§5.3), Bajo = 0 días: no se detiene la operación.
        // Si se usan los 3 días, un correo inofensivo mostraría S/ 60,000 "en riesgo".
        assertAll(
                () -> assertEquals(0, r.diasInterrupcion(), "un evento Bajo no interrumpe la operación"),
                () -> assertMonto("0", r.volumenAfectado(), "sin interrupción no hay volumen afectado"));
    }
}
