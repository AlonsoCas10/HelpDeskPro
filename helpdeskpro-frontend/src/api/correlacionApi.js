import apiClient from './apiClient'

// Módulo de correlación con contexto factoring (especificación §11).

export const obtenerCorrelacionEvento = (eventoId) =>
  apiClient.get(`/correlaciones/eventos/${eventoId}`)
