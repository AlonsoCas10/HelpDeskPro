import apiClient from './apiClient'

// Módulo Data Helper / contexto factoring (especificación §8): clientes y deudores.

const multipart = { headers: { 'Content-Type': 'multipart/form-data' } }

export const listarClientes = () => apiClient.get('/clientes')

export const listarDeudores = () => apiClient.get('/deudores')

export const importarClientesVip = (formulario) =>
  apiClient.post('/clientes/importar-vip', formulario, multipart)

export const importarDeudores = (formulario) =>
  apiClient.post('/deudores/importar', formulario, multipart)

export const listarFacturas = () => apiClient.get('/facturas')
