# Impacto Financiero

## Objetivo

El módulo de Impacto Financiero estima la exposición económica potencial asociada a una incidencia de un correo procesado por FactSafe.

El resultado es una estimación explicable de apoyo a la revisión humana. No representa una pérdida confirmada ni modifica el Risk Score del evento.

## Alcance implementado

El módulo implementado actualmente permite:

- Identificar al cliente de forma simulada a partir del remitente, dominio o RUC encontrado en el correo.
- Buscar el contexto económico cargado para el cliente.
- Calcular la exposición directa potencial cuando el correo contiene un monto explícito compatible con la moneda del cliente.
- Calcular el volumen diario a partir del volumen semanal o utilizar el volumen diario cargado.
- Utilizar cinco días operativos cuando no exista una configuración válida.
- Obtener los días de interrupción configurados en el cliente.
- Aplicar la tabla estándar del MVP cuando no exista una configuración:
  - Bajo: 0 días.
  - Medio: 0 días.
  - Alto: 1 día.
  - Crítico: 2 días.
- Calcular el volumen potencialmente afectado por la interrupción.
- Calcular la pérdida estimada de ingresos cuando existe comisión.
- Determinar la categoría económica frente al umbral configurado en la empresa.
- Persistir el resultado asociado al evento y al cliente.
- Conservar moneda, valores utilizados, confiabilidad, fuentes y explicación del cálculo.
- Consultar el resultado desde el frontend en la pestaña `Impacto financiero` del detalle de un evento.

## Componentes calculados

### Exposición directa potencial

Es el monto explícitamente asociado al correo y relacionado con el cliente identificado.

Se extraen importes vinculados a PEN mediante `S/` o `PEN`, y a USD mediante `USD` o `$`.

El monto se conserva por separado y no se suma al volumen potencialmente afectado.

Si no puede identificarse un monto, se representa como no estimable.

### Impacto por interrupción

El volumen diario se obtiene así:

```text
Volumen diario = Volumen semanal / Días operativos
```

Si no existe volumen semanal y sí existe un volumen diario cargado, se utiliza el valor diario.

Si el volumen semanal existe pero los días operativos no son válidos, se utilizan cinco días operativos por defecto.

El volumen potencialmente afectado se calcula así:

```text
Volumen potencialmente afectado = Volumen diario * Días de interrupción
```

Este volumen describe operaciones potencialmente detenidas o retrasadas. No representa una pérdida confirmada.

### Pérdida estimada de ingresos

```text
Pérdida estimada = Volumen potencialmente afectado * Comisión
```

Si no existe comisión, el volumen afectado puede calcularse, pero la pérdida estimada no se inventa y debe mostrarse como no estimable.

### Categoría económica

La categoría compara el componente económico más significativo disponible, exposición directa o volumen potencialmente afectado, con el umbral relevante de la empresa:

| Categoría | Criterio |
| --- | --- |
| Bajo | Menor al 25% del umbral. |
| Medio | Desde el 25% y menor al 50% del umbral. |
| Alto | Desde el 50% y menor al 100% del umbral. |
| Crítico | Igual o superior al 100% del umbral. |

La categoría no modifica el Risk Score del evento.

## Identificación simulada del cliente

En el flujo actual, la correlación se realiza mediante las siguientes fuentes:

1. Correo autorizado del cliente.
2. RUC encontrado en el asunto o cuerpo del correo.
3. Dominio autorizado del cliente.

La identificación por correo exacto se considera confirmada por contexto.

La identificación por dominio se considera referencial.

Si no puede asociarse un cliente activo, no se crea una incidencia financiera específica.

Esta correlación es temporal y simulada. Cuando se implemente formalmente el módulo de correlación, deberá reemplazarse sin cambiar el cálculo financiero base.

## Persistencia

Cada incidencia conserva una fotografía de los datos utilizados en el cálculo:

- Cliente relacionado.
- Evento relacionado.
- Moneda.
- Exposición directa potencial.
- Volumen potencialmente afectado.
- Pérdida potencial por interrupción.
- Categoría.
- Volumen semanal.
- Volumen diario.
- Comisión.
- Días operativos.
- Tiempo de interrupción aplicado.
- Confiabilidad de la exposición directa.
- Fuentes de los datos.
- Explicación del cálculo.
- Fecha y hora del cálculo.

Los valores faltantes se conservan como ausencia o se muestran como no estimables. No se sustituyen por ceros financieros inventados.

## Generación automática

La incidencia se intenta generar después de guardar un evento nuevo y calcular su Risk Score.

El flujo ejecutado es:

1. Se guarda el evento.
2. Se calcula el Risk Score.
3. Se genera el código `INC-XXX`.
4. Se intenta correlacionar un cliente.
5. Se calcula el impacto financiero.
6. Se persiste la incidencia si existe un cliente válido.
7. Se evita duplicar una incidencia para el mismo evento.

Los eventos existentes deben reprocesarse o volver a persistirse para crear una incidencia. No existe actualmente un proceso masivo de generación para eventos históricos.

## API

### Consultar impacto por evento

```http
GET /impacto-financiero/eventos/{eventoId}
```

Ejemplo:

```http
GET /impacto-financiero/eventos/150
Authorization: Bearer {token}
Accept: application/json
```

Respuestas:

- `200 OK`: devuelve el resultado persistido.
- `400 Bad Request`: el identificador del evento no es válido.
- `404 Not Found`: no existe una incidencia asociada al evento.

La respuesta incluye:

- Identificador de incidencia y evento.
- Cliente y moneda.
- Categoría.
- Confiabilidad de la exposición directa.
- Exposición directa potencial.
- Volumen potencialmente afectado.
- Pérdida estimada de ingresos.
- Volumen semanal y diario.
- Días operativos e interrupción.
- Comisión.
- Fuentes y explicación del cálculo.
- Fecha de cálculo.
- Mensaje que indica que el impacto es potencial.

## Integracion frontend

La vista usa la pestaña existente `Impacto financiero` dentro del detalle de evento.

Al abrir la pestaña:

- Consulta el endpoint usando el identificador del evento seleccionado.
- Muestra un estado de carga.
- Muestra el resumen, exposición directa e interrupción operativa cuando existe un resultado.
- Muestra `Impacto financiero no estimable por falta de contexto` ante `404`.
- Muestra un mensaje de error ante otros fallos de consulta.
- Mantiene separados los componentes económicos y evita presentarlos como pérdida confirmada.

## Reglas implementadas

- El cálculo solo se genera si existe un cliente correlacionado.
- La fuente principal son los datos cargados en Data Helper.
- Exposición directa, volumen afectado y pérdida de ingresos se muestran por separado.
- El volumen afectado no se presenta como pérdida confirmada.
- Los días de interrupción pueden provenir del cliente o de la regla estándar.
- Si falta comisión, no se calcula ni inventa pérdida de ingresos.
- Si falta información suficiente, el valor se muestra como no estimable.
- No se realizan conversiones automáticas entre monedas.
- El resultado conserva trazabilidad de las variables y fuentes utilizadas.
- El Impacto Financiero no modifica el Risk Score.


## Limites actuales

- La correlación formal con contexto factoring todavía no sustituye la simulación por correo, dominio o RUC.
- No existe un proceso masivo para recalcular eventos históricos.
- No existe un endpoint manual para recalcular o reemplazar una incidencia.
- No existe consulta de impacto por una lista general de incidencias.
- No se convierten monedas automáticamente.
- No se generan datos en una operación financiera, Sandbox, SIEM o sistema factoring productivo.
- No se ejecutan acciones sobre Gmail ni operaciones financieras.
