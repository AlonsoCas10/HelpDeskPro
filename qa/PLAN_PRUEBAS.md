# Plan de pruebas de FactSafe (demo)

Estructura basada en ISO/IEC/IEEE 29119-3, resumida. El método (niveles, tipos, técnicas, archivos) está en [`FLUJO_QA.md`](FLUJO_QA.md).

## 1. Contexto

FactSafe es una **demo**: un prototipo académico que detecta amenazas en correos para empresas de factoring. Usa **datos simulados**, cuentas de prueba del equipo y un despliegue en Render gratuito con una base RDS compartida.

Por eso el objetivo de QA no es garantizar un producto sin errores, sino:

1. **Demostrar que el flujo principal funciona** de punta a punta.
2. **Conocer y documentar el estado real** de cada historia: qué cumple, qué falla y qué falta.
3. **Medir si el detector cumple su objetivo** (objetivo 4 de la especificación).

## 2. Alcance

**Entra:** las 12 historias de usuario del MVP, contra sus criterios de aceptación.

**No entra:**

- pruebas de carga y estrés;
- compatibilidad entre navegadores y dispositivos;
- portabilidad;
- pruebas con usuarios externos;
- pentest completo.

HU09 (desglose del Risk Score), HU13 (estado del evento) y HU14 (alertas) **se retiraron del alcance** por decisión del equipo: se incorporarán después de la retroalimentación de los usuarios del MVP. No se prueban ni cuentan como defectos, y tampoco lo que dependía de ellas (el estado del evento y la explicación de la regla activada, ANA-01).

**Punto de partida** (revisión del código de `integracion-final`, 2026-12-03): 41 defectos abiertos (12 de severidad alta), 3 decisiones pendientes del equipo, 7 correcciones por verificar y 8 corregidas. El detalle está en `qa/HUnn/HUnn_Hallazgos.csv`.

## 3. Enfoque

| Nivel | Qué se prueba | Herramienta | Estado |
|---|---|---|---|
| Componente | Reglas del backend y del frontend | JUnit 5 + Mockito, `node --test`, en el CI | Hecho |
| Integración | Set crítico de API: 33 casos marcados con `set_postman` en los CSV | Postman + Newman | Ejecutado el 2026-12-03 contra `FactSafeDB_dev`: 21 pasaron, 10 fallaron, 2 bloqueados |
| Sistema | 5 recorridos que siguen el guion de la demo: configurar → cargar Excel → llega un correo → revisar el evento → seguir los pasos | Manual con guion | Diseñado |
| Aceptación | Criterios de cada historia, validados con el responsable o el docente, más la evaluación del detector | Lista de criterios y script de métricas | Evaluación del detector diseñada; falta acordar quién valida la lista de criterios |

| Tipo | Cómo se prueba |
|---|---|
| Funcional, fiabilidad, seguridad | Casos de los tres niveles, según la categoría del criterio |
| Seguridad (complemento) | Escaneo pasivo con OWASP ZAP sobre la aplicación desplegada |
| Rendimiento | Clasificación en el servidor ≤ 1 s (límite de 1 s de Nielsen) y de punta a punta ≤ 60 s (informativo: incluye la demora de Google) |
| Usabilidad | Evaluación heurística (10 heurísticas de Nielsen) por 2 evaluadoras |
| Regresión | El CI en cada push, con la compuerta de fallas conocidas |

**Prioridad:** primero lo que **se va a mostrar en la demo**, después el resto por severidad del riesgo.

## 4. Trabajo pendiente de diseño

| Pieza | Qué falta |
|---|---|
| Recorridos de sistema | ✅ Diseñados: HU02-CP-E-23, HU03-CP-E-23, HU04-CP-E-18, HU07-CP-E-11 y HU12-CP-E-10 |
| Rendimiento | ✅ Diseñado: clasificación en el servidor ≤ 1 s (HU08-CA-15) y de punta a punta ≤ 60 s (HU04-CA-15) |
| Usabilidad | ✅ Diseñado: un criterio por pantalla y la plantilla en `qa/plantillas/evaluacion-heuristica.md` |
| Seguridad (ZAP) | ✅ Diseñado: escaneo pasivo en `qa/SEGURIDAD_ZAP.md` (HU01-CA-13) |
| Evaluación del detector | ✅ Diseñada en `qa/EVALUACION_DETECTOR.md` (HU08-CA-16). Falta construir el conjunto de 40 correos y la prueba que calcula las métricas |
| Integración | ✅ Colección en `qa/postman/` con los 33 casos del set |

## 5. Entorno y datos

| Entorno | Uso |
|---|---|
| Backend local + `FactSafeDB_dev` | Pruebas de integración. Escriben datos, por eso nunca van contra la aplicación desplegada |
| Aplicación desplegada (Render + `FactSafeDB`) | Recorridos de sistema, evaluación heurística y escaneo ZAP, con cuentas de prueba |

- **Datos:** simulados. RUC de prueba con prefijo `20999` y dominios `qa-…`.
- **Cuentas:** una con rol de administrador y otra sin rol.
- **Tokens:** se copian de la sesión y vencen en 1 hora.

## 6. Criterios de entrada y de salida

**Para empezar a probar una historia:**

- su código está en `integracion-final`;
- sus criterios y casos están en los CSV;
- el entorno de pruebas responde.

**Para darla por probada:**

1. Cada criterio tiene al menos un caso.
2. Los casos del set y de la demo tienen resultado.
3. Cada falla o bloqueo tiene su hallazgo.
4. El CI está en verde.

**Para la demo:**

- los 5 recorridos pasan;
- ningún hallazgo abierto rompe el guion de la demo;
- los demás hallazgos están registrados y el equipo los conoce.

Un hallazgo abierto **no bloquea** la demo si cumple esas condiciones.

## 7. Riesgos de la demo

| Riesgo | Qué hacer |
|---|---|
| Render tarda unos 8 s en el primer acceso (arranque en frío) | Abrir la aplicación unos minutos antes de presentar |
| Los tokens vencen en 1 hora | Iniciar sesión justo antes de cada sesión de pruebas o de la demo |
| La integración con Gmail depende de Google y Pub/Sub | Tener eventos ya cargados para mostrar si Gmail no responde |
| La base RDS es compartida y no hay `DELETE /eventos` | Probar en `FactSafeDB_dev`; los datos de prueba llevan prefijo QA |
| Hallazgos de severidad alta abiertos (permisos por rol, validaciones) | Informarlos al equipo y evitar mostrarlos como funcionalidades terminadas |
| Un mismo evento puede mostrar niveles distintos según la pantalla (límites corridos un punto) | Elegir para la demo eventos con puntajes lejos de los límites 25, 50 y 75 hasta que se corrija |

## 8. Entregables

- CSV de criterios, casos y hallazgos por historia (`qa/HUnn/`).
- Pruebas automáticas de componente y el CI.
- Colección de Postman y su reporte de Newman.
- Guiones y resultados de los recorridos de sistema.
- Informe de la evaluación del detector, de la heurística y del escaneo ZAP.
- Reporte final con la matriz nivel × tipo (`node qa/matriz.mjs`) y el estado de los hallazgos.

## 9. Responsables

| Rol | Quién |
|---|---|
| Diseño y ejecución de pruebas | Alejandra y Judith (QA) |
| Corrección de hallazgos | Equipo de desarrollo |
| Validación de aceptación | Responsable del producto o docente |
