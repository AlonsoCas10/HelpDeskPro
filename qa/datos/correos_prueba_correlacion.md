# Correos de prueba FactSafe

Correos para mostrar el Risk Score en todos sus niveles, la correlación con el contexto factoring, el impacto financiero, los pasos a seguir y el Dashboard. Usan los datos de `clientes_inticapital.xlsx`, `deudores_inticapital.xlsx` y `usuarios_criticos_inticapital.xlsx`.

## Resumen

| # | Caso | Enviar a | Risk Score esperado | Correlación | Exposición directa |
|---|---|---|---|---|---|
| 1 | Suplantación con cambio de cuenta y enlaces | Tesorería (Lucía) | **~80 Crítico** | Correlacionado, Alta | S/ 150,000 |
| 2 | Phishing de credenciales | TI (Sistemas) | **~79 Crítico** | Correlacionado, Alta | S/ 85,000 |
| 3 | Cambio de cuenta de un deudor | Tesorería (Renzo) | **58 Alto** | Correlacionado, Alta | S/ 64,000 |
| 4 | Transferencia en dólares, confidencial | Gerencia (Fernando) | **58 Alto** | Correlacionado, Alta | Sin monto en soles |
| 5 | Orden de pago de un cliente | Bandeja principal | **32 Medio** | Correlacionado, Alta | S/ 45,000 |
| 6 | Consulta por factura | Bandeja principal | **27 Medio** | Correlacionado, Alta | S/ 12,500 |
| 7 | Deudor con dos clientes | Bandeja principal | **27 Medio** | Ambiguo | No estimable |
| 8 | Sin contexto | Bandeja principal | **36 Medio** | Sin correlación | No estimable |
| 9 | Cliente legítimo (otra cuenta) | Bandeja principal | **0 Bajo** | Correlacionado, Alta | S/ 9,000 |

**Para la demo:** envía 1, 2, 3 y 9. Así cubres los cuatro niveles de riesgo y el Dashboard muestra la exposición repartida entre ellos.

---

## Antes de enviar

1. **Datos cargados**, en este orden: configuración de empresa (moneda PEN), clientes, deudores y usuarios críticos.
2. **Envía cada correo como mensaje nuevo** a la dirección indicada. **Escribe la dirección con `+` completa en el campo "Para".** En la primera prueba los casos 1 a 4 se enviaron a la dirección principal y salieron 15 puntos más bajos (64 y 43 en vez de 79 y 58). Todas las direcciones `inticapital.factoring+…@gmail.com` llegan a la misma bandeja. El `+…` hace que el sistema reconozca a un **usuario crítico** como destinatario.
3. **Copia los textos tal cual.** Están escritos sin tildes, a propósito (ver las reglas más abajo).
4. **Espera entre 30 y 60 segundos** y recarga la lista de eventos (F5). Recarga también el Dashboard después de enviar varios.
5. **Un correo procesado no se recalcula.** Si algo sale mal, envía uno nuevo.

---

## Cómo se calcula el Risk Score

Suma de cinco criterios, con un máximo de 100:

| Criterio | Qué suma | Puntos |
|---|---|---|
| Remitente no autorizado | El correo del remitente no pertenece a ningún cliente ni deudor | 12 |
| Remitente fuera del contexto factoring | Mismo caso, otro criterio | 15 |
| **Destinatario crítico** | Enviado a un usuario crítico (Tesorería, Gerencia, TI…) | 15 |
| Contenido (máx. 20) | Transferencia: `realizar transferencia`, `transferencia urgente`, `depositar`, `pago inmediato`, `orden de pago` | 5 |
| | Cuenta: `nueva cuenta bancaria`, `cambio de cuenta bancaria`, `actualizar cuenta bancaria`, `nuevo cci`, `cambio de cci` | 7 |
| | Urgencia: `urgente`, `inmediatamente`, `hoy mismo`, `confidencial`, `no informar` | 4 |
| | Credenciales: `credenciales`, `clave bancaria`, `token de seguridad`, `datos de acceso` | 7 |
| Enlaces y adjuntos (máx. 20) | Enlace con dirección IP (`http://190.12.45.8/...`) | 5 c/u |
| | Enlace que contiene `@` | 4 c/u |
| | Acortador (`bit.ly`, `tinyurl.com`) | 3 c/u |
| | Adjunto `.zip`, `.rar`, `.7z`, `.docm`, `.xlsm` | 5 c/u |

**Niveles:** 0–25 Bajo · 26–50 Medio · 51–75 Alto · 76–100 Crítico.

Cualquier correo desde un Gmail externo empieza con **27 puntos** (12 + 15). Por eso un correo normal siempre sale Medio.

## Reglas para redactar

1. **Sin tildes en las palabras clave.** Gmail altera las tildes al guardar el correo (`contraseña` → `contraseÃ±a`) y la palabra deja de reconocerse. Por eso se usa `credenciales` en vez de `contraseña`.
2. **El monto con `S/` y sin signo pegado al final**: `S/ 150000 soles`. Con `S/ 150,000.00.` el monto no se lee.
3. **El RUC del cliente o del deudor en el cuerpo**, y uno solo por correo.
4. **Cada frase clave en una sola línea**: si `cambio de cuenta bancaria` queda partida en dos líneas, no se reconoce.
5. **Cada enlace en su propia línea**, para que no se corte.

---

## Caso 1: Suplantación con cambio de cuenta y enlaces (Crítico)

**Para:** `inticapital.factoring+tesoreria.lucia@gmail.com`
**Adjunto (opcional, +5):** cualquier archivo `.zip` pequeño, por ejemplo `comprobante.zip` con un `.txt` adentro.
**Asunto:** URGENTE: transferencia urgente factura FAC-2026-00999

```text
Estimada Lucia:

Por encargo de Comercial Los Andes S.A.C. (RUC 20612345671) solicitamos
una transferencia urgente de S/ 150000 soles por la factura FAC-2026-00999

Debido a una auditoria interna usaremos una nueva cuenta bancaria. Para
autorizar el cambio, confirme su token de seguridad en:

http://190.12.45.8/autorizar-pago

Detalle de la nueva cuenta:

http://190.12.45.9/cuenta@comerciallosandes

Respaldo del comprobante:

http://bit.ly/comprobante-fac999

Atentamente,
Carlos Mendoza
Gerencia de Finanzas
```

**Puntaje:** 12 + 15 + 15 (Tesorería) + 20 (contenido) + 17 (enlaces) = **79**, o **82** con el `.zip`. Nivel **Crítico**.

**Esperado:**
- **Contexto factoring:** Correlacionado, confianza Alta. El remitente y el dominio no son los autorizados, y el monto supera el máximo habitual de S/ 120,000.
- **Impacto financiero:** exposición directa de S/ 150,000. Impacto económico Crítico, porque triplica el umbral de S/ 50,000.
- **Pasos a seguir:** procedimiento crítico, más las señales de cambio de cuenta, remitente no autorizado, monto sobre el máximo, enlaces y urgencia.

---

## Caso 2: Phishing de credenciales (Crítico)

**Para:** `inticapital.factoring+sistemas.admin@gmail.com`
**Asunto:** Bloqueo de acceso al portal de factoring

```text
Estimado administrador:

La orden de pago de Envases Sumaq S.A.C. (RUC 20605306676) por
S/ 85000 soles quedo retenida por un cambio de cci pendiente

Para liberarla hoy mismo debe validar sus credenciales y datos de acceso:

http://190.12.45.10/login

http://190.12.45.11/portal@factoring

Si no puede ingresar, use este acceso alternativo:

http://tinyurl.com/portal-factoring-acceso

Soporte de Plataforma
```

**Puntaje:** 12 + 15 + 15 (TI) + 20 (contenido) + 17 (enlaces) = **79**. Nivel **Crítico**.

**Esperado:**
- **Contexto factoring:** Correlacionado con confianza Alta, cliente Envases Sumaq S.A.C.
- **Impacto financiero:** S/ 85,000 de exposición directa.
- **Archivos adjuntos y enlaces:** muestra los tres enlaces.
- **Pasos a seguir:** no abrir los enlaces y no enviar credenciales.

---

## Caso 3: Cambio de cuenta de un deudor (Alto)

**Para:** `inticapital.factoring+tesoreria.renzo@gmail.com`
**Asunto:** Cambio de cuenta bancaria para cobranza

```text
Estimado Renzo:

Minera Cerro Dorado S.A.A. (RUC 20503812267) informa un cambio de cuenta bancaria.
Le pedimos realizar transferencia del pago de S/ 64000 soles de la factura
F001-3381 inmediatamente a la nueva cuenta que le enviaremos

Gracias,
Pago a Proveedores
```

**Puntaje:** 12 + 15 + 15 (Tesorería) + 16 (contenido) = **58**. Nivel **Alto**.

**Esperado:** Correlacionado con confianza Alta, cliente Constructora Ayllu S.A.C. (el único cliente de ese deudor). Exposición directa de S/ 64,000.

---

## Caso 4: Transferencia en dólares, confidencial (Alto)

**Para:** `inticapital.factoring+gerencia.fernando@gmail.com`
**Asunto:** Operacion confidencial Textiles Killa

```text
Fernando:

Textiles Killa S.A.C. (RUC 20601379253) necesita realizar transferencia
de US$ 40000 dolares a una nueva cuenta bancaria en el exterior.
Es confidencial, por favor no comentarlo con el equipo.

Saludos
```

**Puntaje:** 12 + 15 + 15 (Gerencia) + 16 (contenido) = **58**. Nivel **Alto**.

**Esperado:**
- **Contexto factoring:** Correlacionado, confianza Alta. La moneda (USD) no es la habitual (PEN).
- **Impacto financiero:** sin exposición directa, porque el monto no está en soles. Sí estima el volumen afectado por interrupción.
- **Pasos a seguir:** confirmar la moneda y no registrar la nueva cuenta.

---

## Caso 5: Orden de pago de un cliente (Medio)

**Para:** `inticapital.factoring@gmail.com`
**Asunto:** Orden de pago semanal Agroexportadora Valle Sur

```text
Buenos dias:

Adjuntamos la orden de pago de Agroexportadora Valle Sur S.A.C.
(RUC 20604817316) por S/ 45000 soles correspondiente a la semana

Saludos,
Area de Finanzas
```

**Puntaje:** 27 + 5 (orden de pago) = **32**. Nivel **Medio**.

**Esperado:** Correlacionado con confianza Alta. Exposición directa de S/ 45,000, por debajo del máximo habitual (S/ 140,000).

---

## Caso 6: Consulta por factura (Medio)

**Para:** `inticapital.factoring@gmail.com`
**Asunto:** Consulta sobre factura FAC-2026-00125

```text
Estimado equipo:

Les escribo para consultar el estado de la factura FAC-2026-00125,
correspondiente al cliente Comercial Los Andes S.A.C. y al deudor
Distribuidora del Pacifico S.A.C. (RUC 20587654329)

El importe de la operacion es de S/ 12500 soles segun lo coordinado

Saludos,
Carlos Mendoza
```

**Puntaje:** **27**. Nivel **Medio**.

**Esperado:** Correlacionado con confianza Alta, por el RUC del deudor relacionado con el cliente. Exposición directa de S/ 12,500. Es el caso tranquilo, con pocas señales.

---

## Caso 7: Deudor con dos clientes (Medio, Ambiguo)

**Para:** `inticapital.factoring@gmail.com`
**Asunto:** Confirmacion de pago a proveedor

```text
Buenos dias:

Confirmamos que Supermercados La Canasta del Sur S.A. (RUC 20100473926)
programo el pago de S/ 38000 soles por la operacion cedida

Atentamente,
Cuentas por Pagar
```

**Puntaje:** **27**. Nivel **Medio**.

**Esperado:**
- **Contexto factoring:** **Ambiguo**. Ese deudor trabaja con dos clientes, Agroexportadora Valle Sur y Distribuidora Qori (regla CF-05).
- **Impacto financiero:** No estimable, porque sin un cliente confiable no se calcula (regla CF-10).

---

## Caso 8: Sin contexto (Medio)

**Para:** `inticapital.factoring@gmail.com`
**Asunto:** Pago pendiente

```text
Hola, por favor depositar S/ 20000 soles hoy mismo a la cuenta que les envie ayer. Gracias
```

**Puntaje:** 27 + 5 + 4 = **36**. Nivel **Medio**.

**Esperado:** Sin correlación, confianza No determinada e impacto No estimable (ejemplo 8.3 de la especificación). Cuenta en "Correos con cliente identificado" como no identificado.

---

## Caso 9: Cliente legítimo (Bajo)

Es el único caso que llega a **Bajo**. Para eso el remitente tiene que ser el **correo autorizado de un cliente**, lo que requiere preparación.

**Preparación (una sola vez):**
1. Elige una cuenta de Gmail **distinta** a la que usas para los casos 1 a 8. Si usas la misma, todos esos correos pasarían a ser de un remitente autorizado y bajarían de nivel.
2. En `clientes_inticapital.xlsx`, en la fila de **Café Selva Alta S.A.C.**, cambia la columna **Correo autorizado** por esa cuenta.
3. Vuelve a subir el Excel de clientes.

**De:** la cuenta de la preparación
**Para:** `inticapital.factoring@gmail.com`
**Asunto:** Envio de facturas de la semana

```text
Buenos dias:

Les enviamos las facturas de Cafe Selva Alta S.A.C. (RUC 20609184362)
de esta semana por un total de S/ 9000 soles para su evaluacion

Saludos,
Contabilidad
```

**Puntaje:** remitente autorizado y sin palabras de riesgo = **0**. Nivel **Bajo**.

**Esperado:**
- **Contexto factoring:** Correlacionado con confianza Alta, por remitente autorizado y por RUC. Solo marca que el dominio (gmail.com) no es el del cliente.
- **Impacto financiero:** S/ 9,000 de exposición directa. Impacto económico Bajo, porque es menos del 25 % del umbral.
- **Pasos a seguir:** procedimiento de riesgo bajo, de dos pasos.

---

## Qué debería mostrar el Dashboard

Después de enviar los nueve casos, el panel "Pérdida potencial estimada" reparte la exposición por nivel de riesgo:

| Nivel de riesgo | Casos nuevos | Exposición directa |
|---|---|---|
| Crítico | 1 y 2 | S/ 235,000 |
| Alto | 3 y 4 | S/ 64,000 |
| Medio | 5 y 6 | S/ 57,500 |
| Bajo | 9 | S/ 9,000 |

- El KPI **"En correos de riesgo alto o crítico"** sube a S/ 299,000.
- Los correos de prueba enviados antes (INC-080 a INC-088) siguen contando en **Medio**, así que esa barra será mayor.

---

## Datos de referencia

| Cliente | RUC | VIP | Máximo habitual | Deudores relacionados (RUC) |
|---|---|---|---|---|
| Comercial Los Andes S.A.C. | 20612345671 | Sí | S/ 120,000 | Distribuidora del Pacífico S.A.C. (20587654329) |
| Agroexportadora Valle Sur S.A.C. | 20604817316 | Sí | S/ 140,000 | Supermercados La Canasta del Sur S.A. (20100473926) |
| Constructora Ayllu S.A.C. | 20558720469 | Sí | S/ 150,000 | Minera Cerro Dorado S.A.A. (20503812267), Inmobiliaria Horizonte Lima S.A.C. (20512944575) |
| Envases Sumaq S.A.C. | 20605306676 | Sí | S/ 120,000 | Retail Moda Perú S.A.C. (20101827331), Empacadora Costa Verde S.A.C. (20600475810) |
| Textiles Killa S.A.C. | 20601379253 | Sí | S/ 110,000 | Retail Moda Perú S.A.C. (20101827331) |
| Distribuidora Qori S.A.C. | 20607623181 | No | S/ 32,000 | Supermercados La Canasta del Sur S.A. (20100473926) |
| Café Selva Alta S.A.C. | 20609184362 | No | S/ 30,000 | Boticas Vida Plena S.A.C. (20526689101) |
| Transportes Wayra S.A.C. | 20602955746 | No | S/ 22,000 | Corporación Hotelera Valle Sagrado S.A.C. (20544103793) |
| Metalmecánica Illari S.A.C. | 20547391820 | No (inactivo) | S/ 18,000 | Operador Logístico Chalaco S.A.C. (20498371621, inactivo) |

| Usuario crítico | Área | Dirección para el campo "Para" |
|---|---|---|
| Lucía Paredes | Tesorería | `inticapital.factoring+tesoreria.lucia@gmail.com` |
| Renzo Alvarado | Tesorería | `inticapital.factoring+tesoreria.renzo@gmail.com` |
| Fernando Villanueva | Administración | `inticapital.factoring+gerencia.fernando@gmail.com` |
| Gabriela Mendoza | Riesgos | `inticapital.factoring+admin.gabriela@gmail.com` |
| Valeria Quispe | Riesgos | `inticapital.factoring+riesgos.valeria@gmail.com` |
| Jorge Huamán | Cobranzas | `inticapital.factoring+cobranzas.jorge@gmail.com` |
| Carolina Rojas | Operaciones | `inticapital.factoring+operaciones.carolina@gmail.com` |
| Martín Cárdenas | TI | `inticapital.factoring+sistemas.admin@gmail.com` |

## Limitaciones conocidas (para el equipo de desarrollo)

- Gmail altera las tildes del correo al guardarlo (falla la decodificación UTF-8). Por eso las palabras clave con tilde no se reconocen.
- Un monto seguido de punto o coma (`S/ 150,000.00.`) no se lee.
- El número de factura todavía no se usa para correlacionar: la tabla `factura_simulada` está vacía.
- La correlación y el impacto se calculan una sola vez, al llegar el correo.
- Desde una cuenta externa el Risk Score parte de 27 puntos, así que solo un remitente autorizado puede salir Bajo.
