import apiClient from './apiClient'

// Módulo de impacto financiero (especificación §13).

export const obtenerResumenImpacto = () => apiClient.get('/impacto-financiero/resumen')

export const obtenerImpactoEvento = (eventoId) =>
  apiClient.get(`/impacto-financiero/eventos/${eventoId}`)
