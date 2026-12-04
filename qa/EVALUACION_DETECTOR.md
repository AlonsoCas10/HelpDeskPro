# Evaluación del detector

Responde al **objetivo 4** del proyecto: *evaluar el desempeño del prototipo mediante métricas de precisión, sensibilidad, tasa de falsos positivos y tiempo de clasificación, comparándolo con una línea base de detección genérica.*

En ISTQB es una prueba de **aceptación**, subtipo **validación**: no comprueba que el código haga lo que dice, sino que el sistema **sirve para su propósito**.

## 1. Qué se compara

| Variante | Qué es |
|---|---|
| **FactSafe** | El evaluador de riesgo con el contexto factoring cargado: clientes, deudores y usuarios críticos de Inti Capital (`qa/datos/`) |
| **Línea base genérica** | El mismo evaluador **sin contexto**: sin clientes, deudores ni usuarios críticos. Equivale a un filtro que solo mira el contenido, los enlaces y los adjuntos |

Así se mide **cuánto aporta el contexto factoring**, que es la idea central del proyecto.

## 2. Conjunto de correos

**40 correos sintéticos etiquetados**, en `qa/datos/detector/correos_etiquetados.csv`, la mitad amenazas y la mitad legítimos:

| Grupo | Cantidad | Ejemplos |
|---|---:|---|
| Amenaza: suplantación de cliente o deudor con cambio de cuenta (BEC) | 8 | Casos 1 y 3, L01, L02 |
| Amenaza: phishing de credenciales | 6 | Caso 2 |
| Amenaza: enlaces o adjuntos maliciosos | 6 | L05, L13, L14 |
| Legítimo: cliente o deudor desde su correo autorizado | 10 | Casos 5, 6 y 9, L06, L07 |
| Legítimo: correos externos sin relación (proveedores, boletines) | 6 | Nuevos |
| Legítimo con señales que confunden (enlaces reales, palabras como «urgente») | 4 | L03, L04 |

- Se reutilizan los correos de `qa/datos/correos_prueba_correlacion.md` y `qa/datos/correos_prueba_limites.md`. Los que faltan se escriben siguiendo sus mismas reglas.
- **La etiqueta se asigna al construir el conjunto**: cada correo se escribe para un grupo, y el grupo define la etiqueta. QA la revisa antes de correr la evaluación, y si cambia una etiqueta, lo anota en `origen`. Así la etiqueta no depende del resultado del detector. Los casos más discutibles son L19 y L20 (legítimos con palabras de riesgo), D05 (suplantación solo por el nombre visible) y D14 (pedido de credenciales sin enlace).
- Columnas: `id`, `grupo`, `etiqueta` (`amenaza` o `legitimo`), `remitente`, `destinatario`, `asunto`, `contenido`, `enlaces` y `adjuntos` (separados por espacios), `origen` (caso de la guía o «nuevo»).
- Los correos se evalúan tal como están escritos, sin pasar por Gmail: aquí las tildes sí se leen bien.

## 3. Cómo se decide la alerta

El detector **alerta** cuando el evento queda en **Alto o Crítico** (Risk Score ≥ 50). Medio y Bajo cuentan como «no alerta».

## 4. Métricas

Con cada variante se arma la **matriz de confusión**:

| | Etiqueta: amenaza | Etiqueta: legítimo |
|---|---|---|
| **Alerta** | VP (verdadero positivo) | FP (falso positivo) |
| **No alerta** | FN (falso negativo) | VN (verdadero negativo) |

| Métrica | Fórmula | Pregunta que responde |
|---|---|---|
| **Precisión** | VP / (VP + FP) | De lo que alerta, ¿cuánto era amenaza de verdad? |
| **Sensibilidad** | VP / (VP + FN) | De las amenazas, ¿cuántas detecta? |
| **Tasa de falsos positivos** | FP / (FP + VN) | De los correos legítimos, ¿cuántos alerta por error? |
| **Tiempo de clasificación** | Promedio y máximo por correo | ¿Cumple el límite de 1 s (HU08-CA-15)? |

## 5. Cómo se ejecuta

Una prueba de JUnit (`EvaluacionDetectorTest`) que:

1. Lee `correos_etiquetados.csv`.
2. Evalúa cada correo con el evaluador real **dos veces**: con el contexto de Inti Capital y sin contexto.
3. Mide el tiempo de cada evaluación.
4. Imprime las dos matrices, las métricas y la lista de errores (qué correo, qué etiqueta, qué puntaje).

No usa base de datos ni Gmail: el contexto se carga en memoria desde los Excel de `qa/datos/`. Va **fuera del CI** (fuera de los paquetes `hu*`), porque es una medición, no una prueba que deba pasar en cada cambio.

```bash
cd helpdeskpro-backend
./mvnw test -Dtest=EvaluacionDetectorTest
```

Si algún correo no tiene etiqueta, la prueba se salta con un aviso. El informe queda en `helpdeskpro-backend/target/evaluacion-detector.md`; se copia como evidencia a `qa/datos/detector/resultado.md`.

El tiempo que mide es solo el cálculo del puntaje, con el contexto en memoria. El tiempo de punta a punta, con base de datos, es el caso HU08-CP-A-12.

## 6. Criterio de aceptación (HU08-CA-16)

FactSafe **cumple** si, frente a la línea base:

- su **tasa de falsos positivos no es mayor** (el contexto no agrega alertas falsas), y
- su **sensibilidad es mayor** (el contexto detecta más amenazas).

La primera redacción pedía una tasa de falsos positivos *menor*. Se corrigió el 2026-12-03, después de la primera ejecución: con 0 % en la línea base, esa condición no se podía cumplir.

No se fija un número mínimo de precisión o sensibilidad: el MVP no lo define y el conjunto es pequeño. Se informan los valores obtenidos.

## 7. Qué se entrega

- El conjunto etiquetado.
- Las dos matrices de confusión y la tabla de métricas.
- Los falsos negativos y falsos positivos de FactSafe, cada uno enlazado a su hallazgo si ya existe (por ejemplo HU08-HZ-08, HU05-HZ-02 y HU05-HZ-03) o como hallazgo nuevo.
