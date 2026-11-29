// Utilidades para leer las columnas de los Excel de carga (clientes, deudores, usuarios críticos).

export const normalizarEncabezado = (valor) =>
  String(valor ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]/g, '')
    .toLowerCase()

export const columnasCliente = [
  { titulo: 'RUC', claves: ['ruc'] },
  { titulo: 'Razón social', claves: ['razonSocial', 'razon social'] },
  { titulo: 'Dominio autorizado', claves: ['dominioAutorizado', 'dominio autorizado'] },
  { titulo: 'Correo autorizado', claves: ['correoAutorizado', 'correo autorizado'] },
  { titulo: 'Moneda', claves: ['moneda'] },
  { titulo: 'Monto semanal', claves: ['montoSemanal', 'monto promedio habitual', 'monto promedio'] },
  { titulo: 'Monto diario', claves: ['montoDiario', 'monto diario'] },
  { titulo: 'Monto promedio por operación', claves: ['montoPromedioOperacion', 'monto promedio por operación'] },
  { titulo: 'Monto máximo', claves: ['montoMaximo', 'monto máximo habitual', 'monto máximo'] },
  { titulo: 'Comisión', claves: ['comision', 'comisión'] },
  { titulo: 'Días operativos', claves: ['diasOperativos', 'días operativos'] },
  { titulo: 'Tiempo de interrupción', claves: ['tiempoInterrupcion', 'tiempo interrupción', 'tiempo estimado de interrupción', 'días de interrupción', 'días estimados de interrupción'] },
  { titulo: 'VIP', claves: ['vip'] },
  { titulo: 'Estado', claves: ['activo', 'estado'] },
]

export const valorCliente = (cliente, claves) => {
  const entradas = Object.entries(cliente)
  const entrada = entradas.find(([clave]) => {
    const claveNormalizada = normalizarEncabezado(clave)
    return claves.some(
      (alias) => normalizarEncabezado(alias) === claveNormalizada
    )
  })

  return entrada?.[1] ?? ''
}
