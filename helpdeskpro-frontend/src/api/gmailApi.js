import apiClient from './apiClient'

// Módulo de integración con Gmail (especificación §9).

export const obtenerEstadoGmail = () => apiClient.get('/integraciones/gmail/status')

export const cambiarActivacionGmail = (activo) =>
  apiClient.post(`/integraciones/gmail/activation?enabled=${activo}`)
