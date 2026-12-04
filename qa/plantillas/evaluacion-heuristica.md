# Evaluación heurística de usabilidad

Técnica de inspección (prueba estática): evaluadoras revisan la interfaz contra una lista de principios reconocidos, sin usuarios externos. Se usan las **10 heurísticas de Jakob Nielsen**.

## Alcance

Pantallas: **Configuración**, **Eventos** (listado y detalle) y **Dashboard**. Criterios: HU02-CA-15, HU11-CA-12 y HU15-CA-13.

## Las 10 heurísticas

| # | Heurística | Pregunta guía |
|---|---|---|
| H1 | Visibilidad del estado del sistema | ¿La pantalla informa qué está pasando (cargando, guardado, error)? |
| H2 | Relación con el mundo real | ¿Usa palabras del usuario (factoring, cliente, deudor) y no términos técnicos? |
| H3 | Control y libertad del usuario | ¿Se puede volver atrás o cancelar sin perder trabajo? |
| H4 | Consistencia y estándares | ¿Lo mismo se ve y se llama igual en todas las pantallas (niveles, colores, botones)? |
| H5 | Prevención de errores | ¿La pantalla evita que el usuario se equivoque (validaciones, confirmaciones)? |
| H6 | Reconocer antes que recordar | ¿La información necesaria está a la vista, sin tener que recordarla de otra pantalla? |
| H7 | Flexibilidad y eficiencia | ¿Se llega rápido a lo importante (búsqueda, filtros, accesos directos)? |
| H8 | Diseño estético y minimalista | ¿Muestra solo lo necesario, sin datos de relleno o duplicados? |
| H9 | Ayudar a reconocer y recuperarse de errores | ¿Los mensajes de error dicen qué pasó y qué hacer, en lenguaje claro? |
| H10 | Ayuda y documentación | ¿Hay ayuda donde hace falta (formato del Excel, qué significa cada nivel)? |

## Escala de severidad (Nielsen)

| Severidad | Significado |
|---|---|
| 0 | No es un problema de usabilidad |
| 1 | Cosmético: se corrige si sobra tiempo |
| 2 | Menor: prioridad baja |
| 3 | Mayor: importante corregirlo |
| 4 | Catastrófico: hay que corregirlo antes de la demo |

## Procedimiento

1. **Por separado**, cada evaluadora recorre las tres pantallas con la cuenta de administrador y registra cada problema en una copia de `evaluacion-heuristica.csv`: pantalla, heurística (H1–H10), qué pasa, dónde, severidad y una recomendación.
2. **Juntas**, unifican las dos listas: los problemas repetidos quedan una sola vez y acuerdan la severidad final.
3. Cada problema de severidad 1 o más se registra como hallazgo en el CSV de la historia de su pantalla, con `detectado_por` = `evaluación heurística`.
4. El caso de la pantalla **pasa** si no quedó ningún problema de severidad 3 o 4.
