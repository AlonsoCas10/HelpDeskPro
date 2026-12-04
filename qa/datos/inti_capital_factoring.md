# Inti Capital Factoring S.A.C.

> **Empresa ficticia** creada para las pruebas de QA de FactSafe. Los nombres, RUC, dominios y montos son inventados. Este documento no contiene contraseñas: las de Gmail y Cognito están en *CorreosPrueba*, que vive fuera del repo.

## Sumario

Inti Capital Factoring es una empresa peruana de factoring fundada en 2019, con oficina en San Isidro (Lima). Compra facturas negociables a pymes proveedoras y les adelanta liquidez; luego cobra esas facturas a sus compradores, que suelen ser empresas grandes.

- **Clientes (cedentes):** 8 pymes de agroexportación, construcción, envases, textiles, distribución, café, transporte y metalmecánica. La mitad son VIP por su volumen.
- **Deudores (aceptantes):** 8 compradores grandes (supermercados, minería, inmobiliaria, retail, farmacias, hotelería) que pagan las facturas cedidas.
- **Operación:** unas 12 operaciones diarias en soles, que suman aproximadamente S/ 7 millones desembolsados al mes. Casi todo lo que recibe por correo son facturas electrónicas.
- **Equipo:** 18 colaboradores. Todos los correos de la empresa llegan al buzón `inticapital.factoring@gmail.com`, y cada trabajador simulado es un alias con `+`.
- **Principal riesgo:** Tesorería hace los desembolsos, así que el fraude que más le preocupa es que un supuesto cliente pida pagar a una **nueva cuenta bancaria**.

## Datos del formulario de factoring

Valores para *Configuración → Asistente de datos*, en el mismo orden que el formulario.

### Información de la organización

| Campo | Valor |
|---|---|
| Nombre de la empresa | Inti Capital Factoring S.A.C. |
| Moneda principal | Soles (PEN) |
| Umbral de monto relevante | 50000 |
| Cantidad de colaboradores | 18 |
| ¿Cuál es el área crítica de la organización? | Tesorería |
| Usuarios de áreas críticas | `usuarios_criticos_inticapital.xlsx` |

### Contexto operativo

| Campo | Valor |
|---|---|
| ¿Qué tipo de documentos recibe diariamente? | Facturas |
| Promedio de operaciones diarias | 12 |
| Clientes | `clientes_inticapital.xlsx` |
| Deudores | `deudores_inticapital.xlsx` |

### Perfil de riesgo

| Campo | Valor | Por qué |
|---|---|---|
| Pérdida potencial mínima — VIP | 30000 | Operación VIP pequeña |
| Pérdida potencial máxima — VIP | 150000 | El monto máximo habitual más alto de un cliente VIP (Constructora Ayllu) |
| Pérdida potencial mínima — no VIP | 5000 | Operación no VIP pequeña |
| Pérdida potencial máxima — no VIP | 35000 | Algo por encima del máximo habitual no VIP (Distribuidora Qori, 32000) |
| ¿Qué situaciones o solicitudes de correo considera especialmente riesgosas? | Cambio de cuenta bancaria | |

## Equipo y alias de correo

Todos los alias llegan al buzón de Inti. Los que figuran como críticos están en `usuarios_criticos_inticapital`, así que los correos dirigidos a ellos suman 15 puntos de criticidad.

| ID | Persona | Área y cargo | Alias | ¿Crítico? |
|---|---|---|---|---|
| MAIL02-A01 | Andrés Salazar | Comercial, ejecutivo comercial | `inticapital.factoring+comercial.andres@gmail.com` | No (caso de control) |
| MAIL02-A02 | Valeria Quispe | Riesgos, analista | `inticapital.factoring+riesgos.valeria@gmail.com` | Sí |
| MAIL02-A03 | Jorge Huamán | Cobranzas, analista | `inticapital.factoring+cobranzas.jorge@gmail.com` | Sí |
| MAIL02-A04 | Carolina Rojas | Operaciones, analista | `inticapital.factoring+operaciones.carolina@gmail.com` | Sí |
| MAIL02-A05 | Martín Cárdenas | Sistemas, jefe y soporte técnico de FactSafe | `inticapital.factoring+sistemas.admin@gmail.com` | Sí |
| MAIL02-A06 | Lucía Paredes | Tesorería, jefa | `inticapital.factoring+tesoreria.lucia@gmail.com` | Sí |
| MAIL02-A07 | Renzo Alvarado | Tesorería, analista | `inticapital.factoring+tesoreria.renzo@gmail.com` | Sí |
| MAIL02-A08 | Fernando Villanueva | Gerencia general | `inticapital.factoring+gerencia.fernando@gmail.com` | Sí |
| MAIL02-A09 | Gabriela Mendoza | Riesgos, jefa y **administradora de FactSafe en Inti** | `inticapital.factoring+admin.gabriela@gmail.com` | Sí |

A01 a A05 vienen de *CorreosPrueba* y tienen cuenta en Cognito. A06 a A08 son nuevos: solo reciben correo y no necesitan cuenta en Cognito, salvo que también vayan a entrar a FactSafe.

**Dos perfiles de administración:** Gabriela (A09) es la administradora funcional de FactSafe en Inti: configura la empresa, carga clientes, deudores y usuarios críticos, y activa la integración con Gmail. Martín (A05) es el soporte técnico. A09 necesita una cuenta en Cognito con el rol `ADMINISTRADOR`, porque solo ese rol ve Integraciones y Usuarios y Roles.

**Resto del equipo, sin alias:** 3 ejecutivos comerciales, 1 analista de riesgos, 2 de operaciones, 1 de cobranzas y 2 de contabilidad.

| Área | Personas |
|---|---|
| Gerencia | 1 |
| Comercial | 4 |
| Riesgos | 3 |
| Operaciones | 3 |
| Tesorería | 2 |
| Cobranzas | 2 |
| Contabilidad | 2 |
| Sistemas | 1 |
| **Total** | **18** |

## Clientes (cedentes)

Montos en soles por operación. Archivo: `clientes_inticapital.xlsx`.

| RUC | Razón social | Sector | Promedio | Máximo | VIP | Estado |
|---|---|---|---|---|---|---|
| 20604817316 | Agroexportadora Valle Sur S.A.C. | Agroexportación | 65000 | 140000 | Sí | Activo |
| 20558720469 | Constructora Ayllu S.A.C. | Construcción | 72000 | 150000 | Sí | Activo |
| 20605306676 | Envases Sumaq S.A.C. | Envases | 55000 | 120000 | Sí | Activo |
| 20601379253 | Textiles Killa S.A.C. | Textil | 48000 | 110000 | Sí | Activo |
| 20607623181 | Distribuidora Qori S.A.C. | Distribución | 14000 | 32000 | No | Activo |
| 20609184362 | Café Selva Alta S.A.C. | Café | 12000 | 30000 | No | Activo |
| 20602955746 | Transportes Wayra S.A.C. | Transporte | 9000 | 22000 | No | Activo |
| 20547391820 | Metalmecánica Illari S.A.C. | Metalmecánica | 7000 | 18000 | No | Inactivo |

## Deudores (aceptantes)

Archivo: `deudores_inticapital.xlsx`.

| RUC | Razón social | Sector | Estado |
|---|---|---|---|
| 20100473926 | Supermercados La Canasta del Sur S.A. | Supermercados | Activo |
| 20503812267 | Minera Cerro Dorado S.A.A. | Minería | Activo |
| 20512944575 | Inmobiliaria Horizonte Lima S.A.C. | Inmobiliaria | Activo |
| 20101827331 | Retail Moda Perú S.A.C. | Retail | Activo |
| 20600475810 | Empacadora Costa Verde S.A.C. | Agroindustria | Activo |
| 20526689101 | Boticas Vida Plena S.A.C. | Farmacias | Activo |
| 20544103793 | Corporación Hotelera Valle Sagrado S.A.C. | Hotelería | Activo |
| 20498371621 | Operador Logístico Chalaco S.A.C. | Logística | Inactivo |

## Quién factura a quién

Sirve para redactar correos de prueba creíbles: una factura de un cliente a un deudor que no le compra debería resultar sospechosa.

| Cliente | Factura a |
|---|---|
| Agroexportadora Valle Sur | Empacadora Costa Verde |
| Constructora Ayllu | Inmobiliaria Horizonte Lima, Minera Cerro Dorado |
| Envases Sumaq | Boticas Vida Plena, Supermercados La Canasta del Sur |
| Textiles Killa | Retail Moda Perú |
| Distribuidora Qori | Supermercados La Canasta del Sur |
| Café Selva Alta | Corporación Hotelera Valle Sagrado, Supermercados La Canasta del Sur |
| Transportes Wayra | Minera Cerro Dorado |
| Metalmecánica Illari (inactivo) | Operador Logístico Chalaco (inactivo); ambos dejaron de operar con Inti en 2026 |

## Archivos

Los tres `*_inticapital.xlsx` de esta carpeta se suben tal cual en el formulario, que solo acepta `.xlsx` y `.xls`. No uses CSV: el backend lee clientes y deudores con Apache POI, que no abre ese formato.
