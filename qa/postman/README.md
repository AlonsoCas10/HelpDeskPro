# Set de API en Postman

Colección con los **33 casos críticos de integración** (los marcados con `set_postman = sí` en `qa/HUnn/HUnn_CasosPrueba.csv`). Cada carpeta es un caso y lleva su ID; cada petición tiene sus verificaciones (`pm.test`), así que Postman y Newman dicen si el caso pasó o falló.

| Archivo | Qué es |
|---|---|
| `FactSafe-QA.postman_collection.json` | La colección |
| `FactSafe-QA.plantilla.postman_environment.json` | Plantilla del environment, sin tokens |
| `archivos/` | Excel y archivos de prueba que usan las cargas (datos ficticios, RUC `20999…`) |

## Antes de correr

1. **Backend local contra la base de pruebas.** Las pruebas escriben datos: nunca contra Render.

   ```bash
   DB_NAME=FactSafeDB_dev docker compose up -d --build backend
   ```

2. **Environment.** Importa la plantilla, guárdala como **FactSafe QA local** y completa:

   | Variable | Valor |
   |---|---|
   | `baseUrl` | `http://localhost:8080` |
   | `tokenAdmin` | `access_token` de la cuenta **con** rol de administrador |
   | `tokenUsuario` | `access_token` de la cuenta **sin** rol |
   | `tokenVencido` | Un `access_token` guardado hace más de una hora (opcional: sin él, HU01-CP-A-06 se salta) |

   Para copiar un token: inicia sesión en la aplicación, `F12` → **Application** → **Session Storage** → la clave que empieza con `oidc.user:` → `access_token`. Vence en una hora.

   **No guardes el environment con tokens dentro del repositorio.** Si lo exportas, `.gitignore` ignora todo `*.postman_environment.json` salvo la plantilla.

3. **Carpeta de trabajo.** Las cargas de Excel usan rutas relativas (`archivos/...`). En Postman: **Settings → General → Working directory** = la carpeta `qa/postman` del repositorio.

## Cómo correr

**En Postman:** clic derecho en la colección → **Run collection**, con el environment **FactSafe QA local**. Corre en orden: `00 Preparación` crea la configuración, HU03 carga los clientes de QA que usan HU05, HU07 y HU10, y `99 Limpieza` borra lo creado.

**Con Newman** (desde la raíz del repositorio; `npx` lo descarga sin agregarlo al proyecto):

```bash
npx newman run qa/postman/FactSafe-QA.postman_collection.json \
  -e ruta/a/FactSafe-QA-local.postman_environment.json \
  --working-dir qa/postman \
  --reporters cli,junit --reporter-junit-export qa/postman/informes/newman.xml
```

**Tiempo de clasificación (HU08-CP-A-12):** se corre aparte, con 10 iteraciones, y se anotan el promedio y el máximo:

```bash
npx newman run qa/postman/FactSafe-QA.postman_collection.json -e ... \
  --folder "HU08-CP-A-12 Tiempo de clasificación en el servidor" -n 10
```

## Cómo leer el resultado

- Cada verificación empieza con el ID del caso: el resultado se anota en la columna `resultado` de su CSV.
- **Algunos casos fallan a propósito**: muestran hallazgos abiertos. La descripción de su carpeta dice cuál (por ejemplo, HU01-CP-A-12 → HU01-HZ-03). Un caso que falla y **no** tiene hallazgo es un hallazgo nuevo.
- Un caso que pasa y tenía hallazgo abierto es una **corrección por confirmar**: se cierra el hallazgo.

## Datos que deja

- Configuración: queda vigente la de QA («FactSafe QA») en `FactSafeDB_dev`; no existe una ruta para borrarla.
- Clientes y facturas de QA: los borra `99 Limpieza`.
- Eventos: quedan, porque no existe `DELETE /eventos` (HU08-HZ-07). Todos llevan asunto `QA-…`.
