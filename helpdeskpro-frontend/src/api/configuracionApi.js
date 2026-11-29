import apiClient from './apiClient'

// Módulo de configuración de empresa (especificación §7): empresa, monedas y usuarios críticos.

export const obtenerMonedas = () => apiClient.get('/monedas')

export const obtenerConfiguracion = () => apiClient.get('/configuracion')

export const guardarConfiguracion = (configuracion) =>
  apiClient.post('/configuracion', configuracion)

export const listarUsuariosCriticos = () => apiClient.get('/usuarios-criticos')

export const reemplazarUsuariosCriticos = (configuracionEmpresaId, usuarios) =>
  apiClient.put(`/usuarios-criticos/configuracion/${configuracionEmpresaId}`, usuarios)
