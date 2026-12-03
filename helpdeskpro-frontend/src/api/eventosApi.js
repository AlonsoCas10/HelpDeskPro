import apiClient from './apiClient'

// Módulo de gestión de eventos (especificación §14).

export const listarEventos = () => apiClient.get('/eventos')
