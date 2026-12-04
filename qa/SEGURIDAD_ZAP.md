# Escaneo de seguridad con OWASP ZAP

Complementa las pruebas de seguridad de los casos (sesión, roles, CORS y secretos) con un **escaneo pasivo** de la aplicación desplegada. Criterio: **HU01-CA-13**. Caso: **HU01-CP-E-26**.

## 1. Qué es y por qué pasivo

OWASP ZAP es la herramienta libre de escaneo de seguridad web más usada. Tiene dos modos:

| Modo | Qué hace | ¿Se usa? |
|---|---|---|
| **Pasivo** (*baseline*) | Navega la aplicación y **solo revisa** las respuestas: cabeceras de seguridad, cookies, información expuesta | **Sí** |
| **Activo** | Envía ataques reales (inyección, XSS) | **No**: la aplicación desplegada usa la base real `FactSafeDB`, y un ataque escribe o rompe datos |

## 2. Alcance

| URL | Por qué |
|---|---|
| `https://helpdeskpro-frontend-6har.onrender.com/` | El frontend que ve el usuario |
| `https://helpdeskpro-backend-6zv4.onrender.com/` | El backend sin token: comprueba que no expone nada sin sesión |

Fuera de alcance: Cognito y Google, que no son nuestros, y las rutas con sesión, que ya cubren los casos de API.

## 3. Cómo se ejecuta

Con la imagen oficial de Docker, sin instalar nada más:

```bash
docker run --rm -v "$(pwd)/qa/evidencia-zap:/zap/wrk" ghcr.io/zaproxy/zaproxy:stable \
  zap-baseline.py -t https://helpdeskpro-frontend-6har.onrender.com/ -r zap-frontend.html
```

Se repite con la URL del backend (`-r zap-backend.html`). Antes, abrir la aplicación una vez para evitar el arranque en frío de Render. Los reportes quedan en `qa/evidencia-zap/`, que no se sube a git.

## 4. Cómo se interpretan las alertas

| Riesgo ZAP | Qué hacer |
|---|---|
| **Alto** | Hallazgo de severidad Alta. El caso **falla** |
| **Medio** | Hallazgo de severidad Media |
| **Bajo** | Se revisa: hallazgo de severidad Baja solo si aplica a FactSafe |
| **Informativo** | Se anota en la evidencia, sin hallazgo |

Los hallazgos se registran en `qa/HU01/HU01_Hallazgos.csv` con `detectado_por` = `escaneo ZAP`, y la alerta de ZAP como evidencia.

## 5. Criterio de aceptación (HU01-CA-13)

El escaneo pasivo del frontend y del backend **no reporta alertas de riesgo Alto**.

## 6. Resultado (2026-12-03)

Escaneo pasivo con `ghcr.io/zaproxy/zaproxy:stable`. Los reportes completos están en `qa/evidencia-zap/` y no se suben a git.

**HU01-CP-E-26 pasó:** ningún escaneo reporta alertas de riesgo Alto.

| Sitio | Alto | Medio | Bajo | Informativo |
|---|---:|---:|---:|---:|
| Frontend | 0 | 2 | 5 | 4 |
| Backend (sin token) | 0 | 0 | 0 | 1 |

| Riesgo | Alerta de ZAP | Decisión |
|---|---|---|
| Medio | 10038: falta la cabecera Content-Security-Policy | Hallazgo **HU01-HZ-08** |
| Medio | 10020: falta la protección contra clickjacking | Hallazgo **HU01-HZ-09** |
| Bajo | 90004: faltan Cross-Origin-Embedder/Opener/Resource-Policy | Sin hallazgo: endurecimiento genérico, sin riesgo concreto para FactSafe |
| Bajo | 10063: falta Permissions-Policy | Sin hallazgo: la aplicación no usa cámara, micrófono ni ubicación |
| Bajo | 10035: falta Strict-Transport-Security | Sin hallazgo: solo en `robots.txt` y `sitemap.xml`, que el sitio no tiene |
| Bajo | 10096: marca de tiempo en el JavaScript | Falso positivo: son números dentro del código compilado |
| Informativo | Caché (10015, 10049, 10050) y aplicación moderna (10109) | Solo evidencia |

El backend sin token responde 401 y no expone información.

Las dos cabeceras de HU01-HZ-08 y HZ-09 se configuran en Render, en la sección *Headers* del sitio estático del frontend. Después hay que repetir el escaneo como retest.
