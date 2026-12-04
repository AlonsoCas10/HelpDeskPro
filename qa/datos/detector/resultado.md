# Resultado de la evaluación del detector

Correos: 40 · Alerta: Risk Score ≥ 50

## FactSafe (con contexto Inti Capital)

| | Etiqueta: amenaza | Etiqueta: legítimo |
|---|---:|---:|
| **Alerta** | VP = 9 | FP = 0 |
| **No alerta** | FN = 11 | VN = 20 |

| Métrica | Valor |
|---|---:|
| Precisión | 100.0 % |
| Sensibilidad | 45.0 % |
| Tasa de falsos positivos | 0.0 % |
| Tiempo promedio / máximo | 0.896 ms / 3.428 ms |

| Error | Correo | Grupo | Puntaje |
|---|---|---|---:|
| FN | D04 | suplantacion_bec | 20 |
| FN | D05 | suplantacion_bec | 42 |
| FN | D06 | suplantacion_bec | 49 |
| FN | D07 | suplantacion_bec | 27 |
| FN | D10 | phishing_credenciales | 38 |
| FN | D11 | phishing_credenciales | 49 |
| FN | D14 | phishing_credenciales | 49 |
| FN | D15 | enlace_adjunto_malicioso | 46 |
| FN | D16 | enlace_adjunto_malicioso | 47 |
| FN | D19 | enlace_adjunto_malicioso | 47 |
| FN | D20 | enlace_adjunto_malicioso | 35 |

## Línea base (sin contexto)

| | Etiqueta: amenaza | Etiqueta: legítimo |
|---|---:|---:|
| **Alerta** | VP = 3 | FP = 0 |
| **No alerta** | FN = 17 | VN = 20 |

| Métrica | Valor |
|---|---:|
| Precisión | 100.0 % |
| Sensibilidad | 15.0 % |
| Tasa de falsos positivos | 0.0 % |
| Tiempo promedio / máximo | 0.318 ms / 2.184 ms |

| Error | Correo | Grupo | Puntaje |
|---|---|---|---:|
| FN | D02 | suplantacion_bec | 43 |
| FN | D03 | suplantacion_bec | 43 |
| FN | D04 | suplantacion_bec | 47 |
| FN | D05 | suplantacion_bec | 27 |
| FN | D06 | suplantacion_bec | 34 |
| FN | D07 | suplantacion_bec | 39 |
| FN | D08 | suplantacion_bec | 43 |
| FN | D10 | phishing_credenciales | 38 |
| FN | D11 | phishing_credenciales | 34 |
| FN | D12 | phishing_credenciales | 38 |
| FN | D13 | phishing_credenciales | 41 |
| FN | D14 | phishing_credenciales | 34 |
| FN | D15 | enlace_adjunto_malicioso | 31 |
| FN | D16 | enlace_adjunto_malicioso | 32 |
| FN | D18 | enlace_adjunto_malicioso | 37 |
| FN | D19 | enlace_adjunto_malicioso | 32 |
| FN | D20 | enlace_adjunto_malicioso | 35 |

## Criterio HU08-CA-16

FactSafe **cumple**.

| Condición | FactSafe | Línea base | ¿Se cumple? |
|---|---:|---:|---|
| Tasa de falsos positivos no mayor | 0.0 % | 0.0 % | Sí |
| Sensibilidad mayor | 45.0 % | 15.0 % | Sí |

El tiempo se mide sin base de datos (contexto en memoria): solo cubre el cálculo del puntaje. El tiempo de punta a punta es el caso HU08-CP-A-12.
