# FactSafe

Plataforma web de apoyo para empresas de factoring. Ayuda a detectar, clasificar e interpretar posibles amenazas en correos electrónicos y archivos adjuntos, usando el contexto del negocio para priorizar lo que debe revisarse primero.

> El repositorio y parte del código conservan el nombre anterior del proyecto, HelpDeskPro.

## Qué no hace

FactSafe apoya la revisión humana. No confirma por sí sola que un correo sea fraude, ni elimina, bloquea o pone correos en cuarentena. Tampoco usa inteligencia artificial: el análisis se basa en reglas predefinidas.

## Estado del proyecto

Es un MVP en desarrollo, pensado para demostración con datos simulados. **No está listo para producción.**

| Estado en el backlog | Historias |
|---|---|
| Terminadas | HU01 Acceso, HU02 Configuración, HU03 Carga de contexto, HU04 Integración con Gmail, HU05 Remitente y dominio, HU06 Enlaces y adjuntos, HU07 Correlación, HU08 Risk Score, HU10 Impacto financiero, HU11 Listado de eventos, HU12 Detalle del evento, HU15 Dashboard |
| Retiradas del alcance del MVP | HU09 Factores del Risk Score, HU13 Estado del evento, HU14 Alertas |

Las historias retiradas se incorporarán después de la retroalimentación de los usuarios del MVP. Sus números no se reutilizan: un hueco en la numeración indica una historia retirada.

Una historia terminada en el backlog puede tener hallazgos abiertos. Los criterios, casos de prueba y hallazgos de QA están en [`qa/`](qa/).

## Tecnologías

| Parte | Tecnología |
|---|---|
| Frontend | React 19 y Vite |
| Backend | Spring Boot 4 y Java 21 |
| Base de datos | Amazon RDS (SQL Server) |
| Autenticación | Amazon Cognito |
| Correo | Gmail API y Google Cloud Pub/Sub |
| Ejecución | Docker Compose |

## Estructura del proyecto

```
├── helpdeskpro-backend/          API REST (Spring Boot)
│   └── src/main/java/.../helpdeskpro_backend/
│       ├── config/               Seguridad (Cognito) y CORS
│       ├── configuracion/        Empresa, monedas y usuarios críticos
│       ├── contexto/             Data Helper: clientes, deudores, facturas e importación Excel
│       ├── gmail/                Conexión, lectura y sincronización con Gmail
│       ├── evento/               Eventos de seguridad, adjuntos y enlaces
│       ├── correlacion/          Correlación del correo con el contexto factoring
│       ├── riesgo/               Cálculo del Risk Score
│       └── impacto/              Impacto financiero
├── helpdeskpro-frontend/         Aplicación web (React)
│   └── src/
│       ├── api/                  Llamadas al backend, un archivo por módulo
│       ├── assets/               Imágenes (logo)
│       ├── components/           Pantallas (Dashboard, Eventos, Configuracion) y sus partes
│       │   ├── eventos/          Tabla, formulario y pestañas del detalle
│       │   └── configuracion/    Secciones del Asistente e Integraciones
│       └── utils/                Funciones reutilizables (lectura de Excel)
├── qa/                           Pruebas de QA por historia (HU01…HU15; sin HU09, HU13 ni HU14, retiradas)
├── compose.yaml                  Backend y frontend con Docker Compose
└── compose.demo.yaml             Modo demo: frontend compilado
```

El backend se organiza por módulos, según el mapa de módulos de la especificación funcional. Dentro de cada módulo están juntos el controller, el service, el repository, las entidades y los DTO. En el frontend, cada componente importa su propio `.css`; `App.css` solo tiene los estilos globales y compartidos. Las convenciones completas están en la documentación del equipo (`documentacion/convenciones.md`, fuera de git).

## Requisitos

Solo necesitas Docker con Compose. Para iniciar sesión hacen falta los valores de Cognito, y para recibir correos, los de Gmail.

## Primera vez

1. Copia el archivo de ejemplo y completa los valores. Pide las credenciales al equipo:

   ```bash
   cp .env.example .env
   ```

   Deja `VITE_API_URL` vacía: el frontend usa `/api` y reenvía esas llamadas al backend.

2. Levanta todo:

   ```bash
   docker compose up -d --build
   ```

3. Abre http://localhost:5173

Si cambias `.env`, aplica los cambios con `docker compose up -d --force-recreate`.

## Comandos habituales

| Tarea | Comando |
|---|---|
| Levantar con actualización en vivo | `docker compose up --build --watch` |
| Levantar en segundo plano | `docker compose up -d --build` |
| Aplicar cambios de `.env` | `docker compose up -d --force-recreate` |
| Ver el estado | `docker compose ps -a` |
| Ver los logs del backend | `docker compose logs -f backend` |
| Detener | `docker compose down` |
| Ejecutar las pruebas del backend | `cd helpdeskpro-backend && ./mvnw test` |

La base de datos es Amazon RDS: el backend se conecta con `DB_HOST`, `DB_NAME`, `DB_USER` y `DB_PASSWORD` de `.env`. No hay base de datos local. En la misma instancia hay dos bases:

| Base | Para qué |
|---|---|
| `FactSafeDB` | Base real: la usa la aplicación desplegada |
| `FactSafeDB_dev` | Base de pruebas: migraciones y pruebas de API de `qa/` |

Para levantar el backend contra la base de pruebas sin editar `.env`: `DB_NAME=FactSafeDB_dev docker compose up -d --build backend`. Para volver a la real, el mismo comando sin `DB_NAME=…`.

## Gmail

Por defecto, el backend no lee correos. Para activarlo, cambia estas variables en `.env`:

- `GOOGLE_GMAIL_HISTORICAL_SYNC_ENABLED=true`: revisa la bandeja de entrada al iniciar y cada 30 segundos. Recupera los correos aunque se pierda una notificación.
- `GOOGLE_GMAIL_PUBSUB_ENABLED=true`: recibe avisos de correos nuevos para mostrarlos antes. Requiere credenciales de `gcloud` en un `compose.override.yaml` local.

Después ejecuta `docker compose up -d`.

## Compartir la demo con un túnel

Un túnel de Cloudflare publica la demo en internet para que cualquiera la abra desde su equipo. No necesitas cuenta ni instalar nada, y basta un solo túnel: el frontend reenvía las llamadas al backend.

1. Con la aplicación corriendo, abre el túnel y deja esa terminal abierta:

   ```bash
   docker run --rm --network helpdeskpro-db_default cloudflare/cloudflared:latest tunnel --no-autoupdate --url http://frontend:5173
   ```

   Copia la dirección `https://….trycloudflare.com` que aparece.

2. Pide a quien administre Cognito que añada esa dirección, sin barra final, en **Allowed callback URLs** y **Allowed sign-out URLs**.

3. En `.env`, pon esa dirección en `TUNNEL_URL`. Las variables de Cognito y CORS la toman de ahí:

   ```properties
   TUNNEL_URL=https://….trycloudflare.com
   ```

4. Abre **una terminal nueva** (no cierres la del túnel) y aplica el cambio:

   ```bash
   docker compose up -d --force-recreate backend frontend
   ```

   Usa siempre una terminal nueva después de editar `.env`: una terminal abierta desde antes puede conservar los valores viejos, y esos tienen prioridad sobre `.env`.

5. Abre la dirección en una ventana de incógnito y compártela.

**La dirección cambia cada vez que se inicia el túnel.** Si lo cierras, repite todos los pasos. Mientras dure la demo, inicia sesión desde la dirección del túnel, no desde `localhost`.

**Al terminar:** cierra el túnel con `Ctrl+C`, devuelve `TUNNEL_URL` a `http://localhost:5173`, repite el paso 4 y pide que se quite la dirección de Cognito.

**Si algo falla:**

| Problema | Solución |
|---|---|
| `No matching state found in storage` | El frontend sigue con la dirección anterior. Cierra la terminal (con la papelera, no solo `Ctrl+C`), abre una nueva y repite el paso 4. No hace falta reiniciar Docker. |
| No se guardan cambios o sale `403` al guardar o importar | `TUNNEL_URL` no tiene la dirección actual del túnel (CORS la toma de ahí). Corrígela y repite el paso 4. |
| `redirect_mismatch` en la página de Cognito | La dirección no está registrada en Cognito o la registraron con barra final. |
| Inicias sesión, pero la lista de eventos sale vacía | `VITE_API_URL` debe estar vacía o valer `/api`. Corrígela y repite el paso 4. |
| `network helpdeskpro-db_default not found` | La aplicación no está corriendo. Levántala con `docker compose up -d --build`. |

**Antes de compartir la dirección:** quien tenga una cuenta de Cognito podrá entrar y, por ahora, los permisos por rol no están completos. Compártela solo con personas de confianza, usa datos simulados y confirma que el registro libre esté desactivado.

## Pruebas de QA

Cada historia tiene sus pruebas en [`qa/`](qa/): criterios de aceptación, casos de prueba y hallazgos en CSV. El método (niveles, tipos, flujo y CI) está explicado en [`qa/FLUJO_QA.md`](qa/FLUJO_QA.md). Hay dos tipos de prueba automática:

| Tipo | Qué prueba | Historias | Necesita |
|---|---|---|---|
| Unitarias | Reglas del backend, sin base de datos | HU01 a HU08, HU10, HU11 | Java 21 |
| Unitarias (frontend) | Búsqueda de eventos, pasos a seguir e indicadores del Dashboard, sin navegador | HU11, HU12, HU15 | Node.js 22 |
| API | Llamadas reales al backend: sesión, roles, validaciones. Se ejecutarán con Postman + Newman (en preparación) | Todas las implementadas | La aplicación corriendo |

Requisitos: Node.js 20.6 o superior y, para las unitarias, Java 21.

1. Crea tu archivo de configuración:

   ```bash
   cp qa/.env.example qa/.env
   ```

   Pon `QA_API_URL=http://localhost:8080`. Con eso ya corren las unitarias y las pruebas de API que no necesitan sesión.

   **Las pruebas de API escriben datos:** córrelas con el backend local apuntando a `FactSafeDB_dev` (ver la sección de base de datos), nunca contra la aplicación desplegada, que usa la base real.

2. Corre las pruebas de una historia desde la raíz del repositorio, por ejemplo de HU01:

   ```bash
   node --env-file=qa/.env qa/unitarias.mjs HU01
   ```

Cada caso termina como `pasó`, `falló` o `bloqueado`. **Bloqueado** no es un error: indica qué falta, casi siempre un token.

**Para las pruebas con sesión** hacen falta tokens de las cuentas de prueba (pídelas al equipo). Inicia sesión en la aplicación, abre `F12` → **Application** → **Session Storage** → la clave que empieza con `oidc.user:`, y copia `access_token` e `id_token` en las variables `QA_ACCESS_…` y `QA_ID_…` de `qa/.env`. Los tokens vencen en una hora; si un caso dice "está vencido", copia uno nuevo.

**Para guardar los resultados** en el CSV de casos de prueba, añade `--anotar` al final y pon tu nombre en `QA_QUIEN`. Cada ejecución, con o sin `--anotar`, se agrega a `qa/HUnn/evidencia/`, que no se sube a git.

Algunos casos fallan a propósito: muestran hallazgos abiertos. El CSV de hallazgos de cada historia indica cuáles.

### Integración continua (CI)

GitHub Actions ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) corre en cada push y en cada pull request:

| Trabajo | Qué hace |
|---|---|
| Backend | Ejecuta las pruebas unitarias de QA y pasa sus resultados por la **compuerta de fallas conocidas** |
| Frontend | `eslint`, `npm run build` y las pruebas unitarias de la lógica del frontend (`npm test`, con el ejecutor que trae Node: sin dependencias extra), con la misma compuerta |

La compuerta ([`qa/ci/compuerta-unitarias.mjs`](qa/ci/compuerta-unitarias.mjs)) compara las pruebas que fallan con [`qa/ci/fallas-conocidas.txt`](qa/ci/fallas-conocidas.txt), donde cada falla esperada tiene su caso y su hallazgo. El CI se pone en rojo si **falla una prueba nueva** (regresión) o si **una falla conocida empieza a pasar**. En ese caso hay que verificar la corrección, cerrar el hallazgo en su CSV y quitar la línea de la lista. El resultado se ve en la pestaña **Actions** de GitHub, en el resumen de cada ejecución.

Las pruebas del frontend están en `helpdeskpro-frontend/test/` y se ejecutan con `npm test` desde `helpdeskpro-frontend`.

Para probar la compuerta en tu equipo: `cd helpdeskpro-backend && ./mvnw test -Dtest='com.helpdeskpro.helpdeskpro_backend.hu*.**' -Dmaven.test.failure.ignore=true`, y después, desde la raíz, `node qa/ci/compuerta-unitarias.mjs`.

## Seguridad

- `.env` no se sube a git. `.env.example` solo lleva nombres, nunca valores.
- Las variables `VITE_` llegan al navegador: nunca pongas secretos en ellas.
