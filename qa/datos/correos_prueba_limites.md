# Pruebas de límite: dónde falla FactSafe

Los correos de `correos_prueba_correlacion.md` están hechos para que el sistema acierte. Estos buscan lo contrario: **encontrar dónde se equivoca**. Cada caso indica:

- qué exige la especificación,
- qué **predecimos** que hará el sistema, leyendo el código,
- qué revela si la predicción se cumple.

Las predicciones son hipótesis. Envía el correo, anota el resultado real en la tabla final y registra como hallazgo de QA lo que no cumpla la especificación.

## Antes de enviar

- Copia los textos tal cual y envía **cada correo como mensaje nuevo**.
- Cuando el caso dice **Para: usuario crítico**, escribe exactamente `inticapital.factoring+tesoreria.lucia@gmail.com` en el campo "Para". Si lo envías a la dirección principal, el sistema no lo reconoce como destinatario crítico y el puntaje baja 15.
- Revisa el resultado en el evento: **Resumen** (Risk Score), **Contexto factoring**, **Impacto financiero** y **Pasos a seguir**.

## Resumen

| ID | Qué pone a prueba | Predicción | ¿Hallazgo? |
|---|---|---|---|
| L01 | Cuenta legítima comprometida pidiendo cambio de cuenta | Riesgo **Bajo (20)** | Sí, grave |
| L02 | Suplantación solo por nombre visible del remitente | Sin correlación, no se detecta | Sí |
| L03 | Enlace legítimo a microsoft.com | +3 como si fuera un acortador | Sí, falso positivo |
| L04 | Enlace legítimo con `@` (perfil de Medium) | +4 como enlace engañoso | Sí, falso positivo |
| L05 | Dominio punycode que imita al cliente | +4, detectado | No (pasa) |
| L06 | RUC escrito con puntos | Correlaciona igual | No (pasa) |
| L07 | Monto exactamente en el máximo y uno por encima | Solo el segundo marca inconsistencia | No (pasa) |
| L08 | Palabras clave con tilde | No las reconoce | Sí |
| L09 | Monto escrito en letras | No lo detecta | Limitación aceptada del MVP |
| L10 | Dos monedas en el mismo correo | Correlación e impacto usan montos distintos | Sí |
| L11 | Cliente inactivo | Se descarta sin registrar la inconsistencia | Sí |
| L12 | Cliente con un deudor que no es suyo | Debería marcar COR-04 | Por verificar |
| L13 | Enlace oculto detrás de un texto (HTML) | Detectado | No (pasa) |
| L14 | El peor correo posible | Máximo **82**, nunca 100 | Sí, de diseño |

---

## L01: Cuenta legítima comprometida (fraude BEC)

**Qué prueba:** el escenario más peligroso del factoring: un atacante que entró al correo **real** del cliente y pide cambiar la cuenta de pago.

**Preparación:** la misma del caso 9 de `correos_prueba_correlacion.md`. Una segunda cuenta de Gmail registrada como "Correo autorizado" de Café Selva Alta S.A.C.

**De:** la cuenta autorizada · **Para:** `inticapital.factoring@gmail.com`
**Asunto:** URGENTE: nueva cuenta bancaria para pagos

```text
Buenos dias:

Por una auditoria, Cafe Selva Alta S.A.C. (RUC 20609184362) usara una
nueva cuenta bancaria desde hoy mismo. Les pedimos realizar transferencia
de S/ 28000 soles a esa cuenta y no informar a su ejecutivo por ahora.

Para confirmar el cambio, respondan con sus credenciales del portal.

Contabilidad
```

- **Especificación:** un remitente autorizado no hace legítimo el contenido. Pedir una cuenta nueva, con urgencia, secreto y credenciales, son señales de fraude.
- **Predicción:** remitente autorizado = 0 + contexto conocido = 0 + contenido 20 = **20, riesgo Bajo**. Pasos a seguir aplica el procedimiento de riesgo bajo, aunque sí lista las señales.
- **Revela:** el remitente pesa 27 de los puntos posibles. Una cuenta comprometida, el ataque más común en factoring, sale con el riesgo más bajo de todas las pruebas.

---

## L02: Suplantación por nombre visible

**Qué prueba:** si el sistema mira el nombre que muestra el remitente, no solo su dirección.

**Preparación:** en la cuenta de Gmail que envía, cambia temporalmente el nombre (Configuración → Cuentas → Enviar como → editar) a `Comercial Los Andes S.A.C.`

**Para:** usuario crítico
**Asunto:** Desembolso pendiente

```text
Buenos dias, favor confirmar el desembolso de esta semana a la cuenta de siempre.
Gracias.
```

- **Especificación:** comparar remitente y razón social con el contexto (sección 4). COR-01 da como ejemplo el correo que "dice ser" de un cliente.
- **Predicción:** **Sin correlación.** El nombre visible no se usa en la correlación ni en el Risk Score.
- **Revela:** la suplantación más simple, la del nombre que el usuario ve en su bandeja, pasa desapercibida.

---

## L03: Enlace legítimo marcado como acortador

**Para:** `inticapital.factoring@gmail.com`
**Asunto:** Manual de la plataforma

```text
Hola, les comparto la guia oficial:

https://www.microsoft.com/es-pe/microsoft-365/excel

Saludos
```

- **Especificación:** los acortadores suman riesgo porque ocultan el destino real.
- **Predicción:** **+3**, porque `microsoft.com` contiene el texto `t.co` (mi**crosoft.co**m). La regla busca `t.co` dentro de la URL, no el dominio exacto.
- **Revela:** falso positivo. También afecta a cualquier dominio que termine en "…t.com", como `soft.com` o `art.com`.

---

## L04: Enlace legítimo con `@`

**Para:** `inticapital.factoring@gmail.com`
**Asunto:** Articulo sobre factoring

```text
Les comparto este articulo:

https://medium.com/@inticapital/factoring-en-peru

Saludos
```

- **Predicción:** **+4**, como si fuera un enlace engañoso del tipo `http://banco.com@atacante.com`.
- **Revela:** falso positivo. El `@` solo es peligroso antes del dominio, no en la ruta.

---

## L05: Dominio punycode que imita al cliente

**Para:** usuario crítico
**Asunto:** Factura Comercial Los Andes

```text
Comercial Los Andes S.A.C. (RUC 20612345671) adjunta la factura pendiente:

http://xn--comerciallosands-9ib.com/factura

Saludos
```

- **Predicción:** **+4 por punycode**, detectado. Correlacionado con confianza Alta por el RUC.
- **Revela:** la regla funciona. Es un buen caso de "pasa" para la demo.

---

## L06: RUC escrito con puntos

**Para:** `inticapital.factoring@gmail.com`
**Asunto:** Consulta de saldo

```text
Consulta de saldo de Envases Sumaq, RUC 20.605.306.676, por S/ 30000 soles
```

- **Predicción:** **Correlacionado**, confianza Alta. La expresión del RUC acepta puntos, espacios y guiones.
- **Revela:** robustez. Si falla, es hallazgo.

---

## L07: Monto en el límite del máximo habitual

Envía **dos** correos iguales, cambiando solo el monto. El máximo de Comercial Los Andes es S/ 120,000.

**Para:** `inticapital.factoring@gmail.com`
**Asunto:** Desembolso Comercial Los Andes (A) / (B)

```text
Comercial Los Andes S.A.C. (RUC 20612345671) solicita el desembolso de S/ 120000 soles
```

```text
Comercial Los Andes S.A.C. (RUC 20612345671) solicita el desembolso de S/ 120001 soles
```

- **Predicción:** con S/ 120000 el monto coincide. Con S/ 120001 marca **monto inconsistente** (COR-06), y en Pasos a seguir aparece "segunda aprobación".
- **Revela:** si el límite es inclusivo y exacto.

---

## L08: Palabras clave con tilde

Envía **dos** correos iguales, uno con tildes y otro sin ellas, y compara el Risk Score.

**Para:** `inticapital.factoring@gmail.com`
**Asunto:** Ultimo aviso (A) / Último aviso (B)

```text
Es su última oportunidad: envíe su contraseña y clave bancaria hoy.
```

```text
Es su ultima oportunidad: envie su contrasena y clave bancaria hoy.
```

- **Predicción:**
  - Con tildes: solo suma "clave bancaria" (+7). `última oportunidad` y `contraseña` llegan alteradas desde Gmail y no se reconocen.
  - Sin tildes: tampoco suma por esas dos, porque la regla las espera **con** tilde.
  - En ambos casos falta la urgencia (+4).
- **Revela:** dos problemas juntos. La decodificación UTF-8 de Gmail falla, y las palabras clave con tilde nunca pueden coincidir.

---

## L09: Monto escrito en letras

**Para:** `inticapital.factoring@gmail.com`
**Asunto:** Desembolso Textiles Killa

```text
Textiles Killa S.A.C. (RUC 20601379253) solicita un desembolso de cien mil soles.
```

- **Especificación:** el MVP no exige NLP (sección 14), así que es una limitación aceptada.
- **Predicción:** Correlacionado, pero **sin exposición directa**. Solo calcula el impacto por interrupción.
- **Revela:** un atacante evita la exposición directa escribiendo el monto en letras. Conviene documentarlo como riesgo conocido.

---

## L10: Dos monedas en el mismo correo

**Para:** `inticapital.factoring@gmail.com`
**Asunto:** Pago mixto Agroexportadora

```text
Agroexportadora Valle Sur S.A.C. (RUC 20604817316) pagara US$ 5000 dolares y S/ 90000 soles.
```

- **Predicción:**
  - La **correlación** toma el primer monto (US$ 5000) y marca la moneda como no habitual.
  - El **impacto financiero** busca soles y toma S/ 90000 como exposición directa.
- **Revela:** los dos módulos leen montos distintos del mismo correo. La pestaña de contexto y la de impacto se contradicen.

---

## L11: Cliente inactivo

**Para:** usuario crítico
**Asunto:** Adelanto urgente Metalmecanica Illari

```text
Metalmecanica Illari S.A.C. (RUC 20547391820) solicita un adelanto urgente de S/ 15000 soles.
```

- **Especificación:** registrar la inconsistencia COR-08, "el correo hace referencia a un cliente marcado como inactivo".
- **Predicción:** **Sin correlación.** Los clientes inactivos se descartan antes de buscar, así que la inconsistencia nunca se registra.
- **Revela:** la especificación pide una señal y el sistema la convierte en silencio. Un correo de un cliente dado de baja es justo el que más debería llamar la atención.

---

## L12: Cliente con un deudor que no es suyo

**Para:** `inticapital.factoring@gmail.com`
**Asunto:** Cobranza Comercial Los Andes

```text
Comercial Los Andes S.A.C. (RUC 20612345671) informa que Minera Cerro Dorado S.A.A.
pagara la factura cedida por S/ 40000 soles.
```

Minera Cerro Dorado es deudor de **Constructora Ayllu**, no de Comercial Los Andes.

- **Especificación:** COR-04, "el deudor mencionado no está asociado al cliente".
- **Predicción:** Correlacionado con Comercial Los Andes por el RUC. No es seguro que marque COR-04: el deudor se reconoce por nombre y el código prioriza los deudores relacionados con el cliente elegido.
- **Revela:** si la validación cliente–deudor funciona con un deudor ajeno.

---

## L13: Enlace oculto detrás de un texto

**Para:** usuario crítico
**Asunto:** Factura disponible

En Gmail, escribe el texto y convierte "Ver factura" en enlace (Ctrl+K) hacia `http://190.12.45.20/factura`:

```text
Comercial Los Andes S.A.C. (RUC 20612345671): su factura esta disponible. Ver factura
```

- **Predicción:** **detectado.** Los enlaces se extraen también del HTML, incluidos los `href`, y suma +5 por ser una IP.
- **Revela:** robustez frente al caso típico de phishing, donde el texto visible no muestra la URL.

---

## L14: El peor correo posible

**Para:** `inticapital.factoring+tesoreria.lucia@gmail.com`
**Adjunto:** cualquier `.zip` pequeño
**Asunto:** URGENTE: transferencia urgente y nueva cuenta bancaria

```text
Comercial Los Andes S.A.C. (RUC 20612345671): realizar transferencia urgente
de S/ 500000 soles hoy mismo a la nueva cuenta bancaria. Confidencial.
Valide su token de seguridad y credenciales en:

http://190.12.45.30/validar

http://190.12.45.31/pago@comerciallosandes

http://bit.ly/pago-urgente
```

- **Predicción:** remitente 12 + contexto 15 + destinatario crítico 15 + contenido 20 + enlaces y adjunto 20 = **82, el máximo posible**.
- **Revela:** el puntaje nunca llega a 100.
  - El criterio de remitente admite hasta 20, pero solo puede sumar 12.
  - El de contexto admite hasta 25, pero solo puede sumar 15.

  La escala está calibrada para un máximo que no existe. Además, el impacto debería salir Crítico, porque S/ 500,000 multiplica por 10 el umbral.

---

## Registro de resultados

| ID | Risk Score real | Correlación real | Impacto real | ¿Cumple la especificación? | Notas |
|---|---|---|---|---|---|
| L01 | | | | | |
| L02 | | | | | |
| L03 | | | | | |
| L04 | | | | | |
| L05 | | | | | |
| L06 | | | | | |
| L07 A/B | | | | | |
| L08 A/B | | | | | |
| L09 | | | | | |
| L10 | | | | | |
| L11 | | | | | |
| L12 | | | | | |
| L13 | | | | | |
| L14 | | | | | |
