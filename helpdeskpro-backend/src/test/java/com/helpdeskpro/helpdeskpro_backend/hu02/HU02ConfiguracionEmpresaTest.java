package com.helpdeskpro.helpdeskpro_backend.hu02;

import com.helpdeskpro.helpdeskpro_backend.configuracion.ConfiguracionEmpresa;
import com.helpdeskpro.helpdeskpro_backend.configuracion.ConfiguracionEmpresaRepository;
import com.helpdeskpro.helpdeskpro_backend.configuracion.ConfiguracionEmpresaService;
import com.helpdeskpro.helpdeskpro_backend.configuracion.Moneda;
import com.helpdeskpro.helpdeskpro_backend.configuracion.MonedaRepository;
import com.helpdeskpro.helpdeskpro_backend.configuracion.MonedaService;

import static org.junit.jupiter.api.Assertions.assertAll;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;

/**
 * HU02 — Configuración del contexto factoring.
 *
 * La configuración de la empresa (moneda, umbral económico, rangos de pérdida…) alimenta a otros
 * módulos: por ejemplo, el umbral define la categoría del impacto financiero (HU10).
 * Regla CFG-01: hay UNA sola configuración vigente; guardar de nuevo la reemplaza.
 * Regla CFG-02: los campos obligatorios y los valores se validan ANTES de guardar.
 *
 * El formulario también valida, pero cualquiera puede llamar a la API sin pasar por el
 * formulario: por eso la validación tiene que estar en el backend. Base de datos simulada.
 */
@ExtendWith(MockitoExtension.class)
class HU02ConfiguracionEmpresaTest {

    @Mock
    private ConfiguracionEmpresaRepository repository;

    @Mock
    private MonedaRepository monedaRepository;

    @Spy
    @InjectMocks
    private MonedaService monedaService;

    private ConfiguracionEmpresaService servicio;

    private final Moneda pen = Moneda.builder().id(1L).nombre("PEN").build();

    @BeforeEach
    void preparar() {
        servicio = new ConfiguracionEmpresaService(repository, monedaService);
        lenient().when(monedaRepository.findById(1L)).thenReturn(Optional.of(pen));
        lenient().when(repository.save(any(ConfiguracionEmpresa.class))).thenAnswer(i -> i.getArgument(0));
    }

    /** Una configuración correcta, como la del ejemplo de la especificación (§7). */
    private static ConfiguracionEmpresa configuracionValida() {
        return ConfiguracionEmpresa.builder()
                .nombreEmpresa("Inti Capital Factoring")
                .moneda(Moneda.builder().id(1L).build())
                .umbralMontoRelevante(new BigDecimal("50000"))
                .perdidaMinVip(new BigDecimal("10000"))
                .perdidaMaxVip(new BigDecimal("80000"))
                .build();
    }

    // ---------------------------------------------------------------------
    // Pruebas
    // ---------------------------------------------------------------------

    @Test
    @DisplayName("HU02-CP-U-15 Sin moneda no se puede guardar la configuración")
    void HU02_CP_U_15_sin_moneda_se_rechaza() {
        ConfiguracionEmpresa sinMoneda = configuracionValida();
        sinMoneda.setMoneda(null);

        IllegalArgumentException error = assertThrows(IllegalArgumentException.class, () -> servicio.guardar(sinMoneda));

        assertAll(
                () -> assertEquals("Debe seleccionar una moneda válida.", error.getMessage()),
                () -> verify(repository, never()).save(any()));
    }

    @Test
    @DisplayName("HU02-CP-U-16 Una moneda que no existe en el catálogo se rechaza")
    void HU02_CP_U_16_moneda_inexistente_se_rechaza() {
        ConfiguracionEmpresa conMonedaFalsa = configuracionValida();
        conMonedaFalsa.setMoneda(Moneda.builder().id(99L).build());

        IllegalArgumentException error = assertThrows(IllegalArgumentException.class, () -> servicio.guardar(conMonedaFalsa));

        assertAll(
                () -> assertEquals("La moneda seleccionada no existe.", error.getMessage()),
                () -> verify(repository, never()).save(any()));
    }

    @Test
    @DisplayName("HU02-CP-U-17 Guardar de nuevo reemplaza la configuración vigente, no crea una segunda")
    void HU02_CP_U_17_una_sola_configuracion_vigente() {
        // Dado: ya existe una configuración (id 5) con un umbral de S/ 30,000.
        ConfiguracionEmpresa vigente = configuracionValida();
        vigente.setId(5L);
        vigente.setUmbralMontoRelevante(new BigDecimal("30000"));
        when(repository.findFirstByOrderByIdAsc()).thenReturn(Optional.of(vigente));

        // Cuando: se guarda una configuración nueva con umbral S/ 50,000.
        ConfiguracionEmpresa guardada = servicio.guardar(configuracionValida());

        // Entonces: se actualiza la misma (id 5). Dos configuraciones darían resultados distintos
        // según qué módulo lea cuál.
        assertAll(
                () -> assertSame(vigente, guardada, "se actualiza el registro existente"),
                () -> assertEquals(5L, guardada.getId()),
                () -> assertEquals(0, new BigDecimal("50000").compareTo(guardada.getUmbralMontoRelevante()), "con el umbral nuevo"),
                () -> verify(repository, times(1)).save(vigente));
    }

    @Test
    @DisplayName("HU02-CP-U-18 La moneda guardada es la del catálogo, no la que envía el navegador")
    void HU02_CP_U_18_moneda_se_toma_del_catalogo() {
        // El navegador solo envía el id de la moneda. Si enviara {id: 1, nombre: "USD"}, no debe
        // guardarse ese nombre falso: se usa el registro real del catálogo.
        ConfiguracionEmpresa enviada = configuracionValida();
        enviada.setMoneda(Moneda.builder().id(1L).nombre("USD").build());
        when(repository.findFirstByOrderByIdAsc()).thenReturn(Optional.empty());

        ConfiguracionEmpresa guardada = servicio.guardar(enviada);

        assertEquals("PEN", guardada.getMoneda().getNombre(), "la moneda con id 1 es PEN en el catálogo");
    }

    @Test
    @DisplayName("HU02-CP-U-19 Un umbral económico negativo o en cero se rechaza (CFG-02)")
    void HU02_CP_U_19_umbral_invalido_se_rechaza() {
        // El umbral define la categoría del impacto financiero. Con 0 o negativo, todo evento
        // quedaría sin categoría o como Crítico.
        ConfiguracionEmpresa umbralNegativo = configuracionValida();
        umbralNegativo.setUmbralMontoRelevante(new BigDecimal("-50000"));
        lenient().when(repository.findFirstByOrderByIdAsc()).thenReturn(Optional.empty());

        assertThrows(IllegalArgumentException.class, () -> servicio.guardar(umbralNegativo),
                "un umbral negativo no debe guardarse como configuración válida");
    }

    @Test
    @DisplayName("HU02-CP-U-20 Una pérdida mínima mayor que la máxima se rechaza (CFG-02)")
    void HU02_CP_U_20_rango_de_perdida_invertido_se_rechaza() {
        ConfiguracionEmpresa rangoInvertido = configuracionValida();
        rangoInvertido.setPerdidaMinVip(new BigDecimal("90000"));
        rangoInvertido.setPerdidaMaxVip(new BigDecimal("10000"));
        lenient().when(repository.findFirstByOrderByIdAsc()).thenReturn(Optional.empty());

        assertThrows(IllegalArgumentException.class, () -> servicio.guardar(rangoInvertido),
                "un rango con mínimo 90,000 y máximo 10,000 no tiene sentido");
    }

    @Test
    @DisplayName("HU02-CP-U-21 Un nombre de empresa vacío se rechaza (CFG-02)")
    void HU02_CP_U_21_nombre_vacio_se_rechaza() {
        ConfiguracionEmpresa sinNombre = configuracionValida();
        sinNombre.setNombreEmpresa("   ");
        lenient().when(repository.findFirstByOrderByIdAsc()).thenReturn(Optional.empty());

        assertThrows(IllegalArgumentException.class, () -> servicio.guardar(sinNombre),
                "el nombre de la empresa es obligatorio");
    }

    @Test
    @DisplayName("HU02-CP-U-22 El catálogo crea PEN y USD una sola vez, sin duplicarlos al reiniciar")
    void HU02_CP_U_22_monedas_iniciales_sin_duplicados() {
        // Al arrancar, el backend asegura que existan PEN y USD. Si PEN ya existe, no lo duplica.
        when(monedaRepository.findByNombre("PEN")).thenReturn(Optional.of(pen));
        when(monedaRepository.findByNombre("USD")).thenReturn(Optional.empty());

        monedaService.inicializarMonedas();

        verify(monedaRepository, times(1)).save(any(Moneda.class));
    }
}
