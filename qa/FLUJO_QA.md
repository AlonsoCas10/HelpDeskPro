# Flujo de QA de FactSafe

Vocabulario: **ISTQB** para los niveles, tipos y técnicas; **ISO/IEC 25010** para las características de calidad.

## 1. La idea

Cada historia tiene **criterios de aceptación**. Cada criterio se verifica con **casos de prueba**. Lo que falla se registra como **hallazgo**. El **CI** vuelve a correr las pruebas automáticas en cada cambio.

```
Historia → Criterios → Casos → Ejecución → Hallazgos → Corrección → Retest
                         ▲                                          │
                         └──────── CI: regresión en cada push ◄─────┘
```

## 2. Las tres preguntas de ISTQB

Toda prueba responde tres preguntas:

| Pregunta | Concepto | Valores |
|---|---|---|
| ¿Qué tamaño de pieza pruebo? | **Nivel** | Componente, integración, sistema, aceptación |
| ¿Qué característica pruebo? | **Tipo** | Funcional, no funcional (seguridad, fiabilidad, rendimiento, usabilidad), regresión |
| ¿Cómo diseño los casos? | **Técnica** | Valores límite, particiones de equivalencia, tabla de decisión, exploratoria |

Ejemplo: `HU10-CP-U-08` es de **nivel** componente, **tipo** funcional y **técnica** de valores límite (montos de 12,499.99 y 12,500).

En los CSV, el **nivel** es la letra del ID (`U`, `A`, `E`) y el **tipo** es la categoría del criterio al que pertenece el caso.

## 3. Niveles

| Nivel | Qué prueba | ID | Herramienta | ¿En el CI? |
|---|---|---|---|---|
| **Componente** | Una clase o función sola | `CP-U` | JUnit 5 + Mockito, `node --test` | Sí |
| **Integración** | El backend completo por HTTP: seguridad, validaciones, base de datos. 2 a 4 casos críticos por historia | `CP-A` | Postman + Newman | Más adelante |
| **Sistema** | 5 recorridos de punta a punta, cada uno con su guion: configurar → cargar Excel → llega un correo → revisar el evento → seguir los pasos | `CP-E` | Manual | No |
| **Aceptación** | ¿Sirve para lo que se pidió? | `CA` | Lista de criterios validada con el responsable o el docente, más la evaluación del detector (sección 5) | No |

## 4. Tipos

| Tipo | Característica ISO/IEC 25010 | Cómo se prueba |
|---|---|---|
| **Funcional** | Adecuación funcional | Casos de los tres niveles con categoría Funcionalidad |
| **Fiabilidad** | Fiabilidad | Casos con datos malos o fallas: Excel inválido, campos vacíos |
| **Seguridad** | Seguridad | Casos de tokens, roles y CORS, más un escaneo pasivo con **OWASP ZAP** |
| **Rendimiento** | Eficiencia de desempeño | Medir el **tiempo de clasificación** de un correo |
| **Usabilidad** | Usabilidad | **Evaluación heurística**: 2 evaluadoras revisan Dashboard, Eventos y Configuración contra las 10 heurísticas de Nielsen |
| **Regresión** | — | El CI vuelve a correr los casos en cada cambio |
| **Confirmación** | — | Retest del caso cuando se corrige un hallazgo |

**Pruebas estáticas:** son las que no ejecutan el sistema. Aquí lo son las revisiones de código (por ejemplo, la revisión de hallazgos contra el código actual) y la evaluación heurística.

## 5. Evaluación del detector

Responde al objetivo 4 de la especificación: medir **precisión, sensibilidad, tasa de falsos positivos y tiempo de clasificación** frente a una línea base genérica.

1. Se arma un conjunto de 30 a 50 correos sintéticos etiquetados: phishing, fraude de factura, suplantación de cliente y legítimos.
2. Se pasan por el evaluador y se calcula la matriz de confusión.
3. Se repite **sin el contexto factoring** (línea base), para medir cuánto aporta el contexto.

Es una prueba de **aceptación**, del subtipo **validación**: demuestra que el sistema cumple su propósito.

## 6. Archivos

En `qa/HUnn/`, tres CSV por historia:

| Archivo | ID | Contiene |
|---|---|---|
| `HUnn_CriteriosAceptacion.csv` | `HUnn-CA-01` | Dado / cuando / entonces, fuente, prioridad, **categoría** |
| `HUnn_CasosPrueba.csv` | `HUnn-CP-U-01` | Pasos, esperado, criterio, **resultado** (`pasó`, `falló`, `bloqueado`) |
| `HUnn_Hallazgos.csv` | `HUnn-HZ-01` | Qué falló, evidencia, tipo, severidad, estado |

Cada prueba automática lleva el ID de su caso en el nombre: **trazabilidad** de historia → criterio → caso → código.

## 7. Entornos

- **`FactSafeDB_dev`:** pruebas de integración. Escriben datos, por eso nunca van contra la aplicación desplegada.
- **`FactSafeDB`:** la base real, la que usa Render. Sobre ella solo se hacen pruebas de sistema, con cuentas de prueba.

## 8. CI/CD

- **CI** (GitHub Actions, en cada push): eslint, build y pruebas de componente. Una **compuerta de fallas conocidas** (`qa/ci/fallas-conocidas.txt`) tolera los fallos que ya tienen hallazgo abierto. El CI se pone en rojo si falla algo nuevo (regresión) o si pasa algo que estaba en la lista (hay que cerrar ese hallazgo).
- **CD** (Render despliega `integracion-final`): configurarlo para que **solo despliegue cuando el CI esté en verde**.

## 9. Cuándo una historia está probada

1. Cada criterio tiene al menos un caso.
2. Ningún caso queda sin resultado.
3. Cada falla o bloqueo tiene su hallazgo.
4. El CI está en verde.

*Probada* no significa sin errores: significa que su estado se conoce y está documentado.

## 10. Resumen para el reporte

`node qa/matriz.mjs` genera la tabla **nivel × tipo** y los resultados, leyendo los CSV. Al 2026-12-03:

| Nivel \ Tipo | Funcionalidad | Fiabilidad | Seguridad | Total |
|---|---:|---:|---:|---:|
| Componente (U) | 61 | 34 | 17 | 112 |
| Integración (A) | 12 | 11 | 26 | 49 |
| Sistema (E) | 14 | 6 | 10 | 30 |
| **Total** | **87** | **51** | **53** | **191** |
