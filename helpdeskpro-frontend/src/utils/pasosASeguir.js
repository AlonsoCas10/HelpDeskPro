// Lógica de «Pasos a seguir» (HU12), sin React: se puede probar con node --test.
// 1) Pasos base según el nivel de riesgo del evento.
// 2) Pasos adicionales según señales del propio correo y de la correlación.

export const normalizar = (texto) =>
  String(texto || '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()

export const PASOS_BASE = {
  bajo: {
    resumen: 'Riesgo bajo: seguir el flujo habitual con una verificación mínima.',
    pasos: [
      { texto: 'Confirmar que el remitente y el contenido corresponden a una comunicación esperada.', responsable: 'Operaciones', plazo: 'Mismo día' },
      { texto: 'Continuar con el proceso habitual y archivar el correo con su código de incidente.', responsable: 'Operaciones', plazo: 'Mismo día' },
    ],
  },
  medio: {
    resumen: 'Riesgo medio: verificar antes de actuar sobre lo que pide el correo.',
    pasos: [
      { texto: 'No responder con información sensible ni ejecutar lo solicitado hasta verificar al remitente.', responsable: 'Operaciones', plazo: 'Inmediato' },
      { texto: 'Validar la solicitud con el cliente por un canal ya registrado (teléfono o correo autorizado).', responsable: 'Operaciones', plazo: '24 horas' },
      { texto: 'Registrar el resultado de la verificación en el incidente.', responsable: 'Operaciones', plazo: '24 horas' },
    ],
  },
  alto: {
    resumen: 'Riesgo alto: retener la operación y escalar a Riesgos.',
    pasos: [
      { texto: 'Retener cualquier desembolso u operación relacionada con este correo.', responsable: 'Tesorería', plazo: 'Inmediato' },
      { texto: 'Escalar el incidente al área de Riesgos.', responsable: 'Operaciones', plazo: 'Inmediato' },
      { texto: 'Confirmar la solicitud con el cliente por teléfono, usando el contacto registrado (nunca el del correo).', responsable: 'Riesgos', plazo: 'Mismo día' },
      { texto: 'Notificar a TI para revisar el correo y bloquear el remitente si se confirma el fraude.', responsable: 'TI', plazo: 'Mismo día' },
    ],
  },
  critico: {
    resumen: 'Riesgo crítico: detener operaciones y activar la respuesta a incidentes.',
    pasos: [
      { texto: 'Detener de inmediato desembolsos y cambios de datos del cliente relacionado.', responsable: 'Tesorería', plazo: 'Inmediato' },
      { texto: 'Escalar a Gerencia, Riesgos y TI.', responsable: 'Operaciones', plazo: 'Inmediato' },
      { texto: 'Conservar el correo como evidencia: no borrarlo, no reenviarlo fuera de la empresa.', responsable: 'Todos', plazo: 'Inmediato' },
      { texto: 'Contactar al cliente por un canal registrado para confirmar si el correo es legítimo.', responsable: 'Riesgos', plazo: '1 hora' },
      { texto: 'Bloquear el remitente y el dominio en el correo corporativo si se confirma la suplantación.', responsable: 'TI', plazo: '1 hora' },
    ],
  },
}

// Mismos rangos que el resto de la aplicación. Los correos de Gmail no traen
// "clasificacion", así que primero se usa el Risk Score.
export const nivelDe = (evento) => {
  const score = evento.riskScore == null || evento.riskScore === '' ? null : Number(evento.riskScore)
  if (Number.isFinite(score)) {
    if (score <= 25) return 'bajo'
    if (score <= 50) return 'medio'
    if (score <= 75) return 'alto'
    return 'critico'
  }
  const n = normalizar(evento.clasificacion)
  if (n.includes('critic')) return 'critico'
  if (n.includes('alto')) return 'alto'
  if (n.includes('medio')) return 'medio'
  return 'bajo'
}

export const NOMBRE_NIVEL = { bajo: 'Bajo', medio: 'Medio', alto: 'Alto', critico: 'Crítico' }

export function senalesDelCorreo(evento, correlacion) {
  const texto = normalizar(`${evento.asunto || ''} ${evento.contenidoTexto || ''}`)
  const c = correlacion?.coincidencia || {}
  const pasos = []

  if (/(cuenta bancaria|nueva cuenta|cambio de cuenta|datos bancarios|otra cuenta)/.test(texto)) {
    pasos.push({
      senal: 'Pide cambiar la cuenta bancaria',
      texto: 'No registrar la nueva cuenta. Un cambio de cuenta solo se acepta con confirmación telefónica y documento firmado.',
      responsable: 'Tesorería', plazo: 'Inmediato',
    })
  }
  if (c.correo === false || c.dominio === false) {
    pasos.push({
      senal: 'Remitente o dominio distinto al autorizado',
      texto: 'Tratar el correo como posible suplantación: responder solo al correo autorizado del cliente, nunca al remitente.',
      responsable: 'Operaciones', plazo: 'Inmediato',
    })
  }
  if (c.monto === false) {
    pasos.push({
      senal: 'Monto mayor al máximo habitual del cliente',
      texto: 'Exigir una segunda aprobación antes de procesar el monto.',
      responsable: 'Riesgos', plazo: 'Antes de aprobar',
    })
  }
  if (c.moneda === false) {
    pasos.push({
      senal: 'Moneda distinta a la habitual',
      texto: 'Confirmar con el cliente la moneda de la operación.',
      responsable: 'Operaciones', plazo: 'Antes de aprobar',
    })
  }
  if (evento.enlaces?.length > 0) {
    pasos.push({
      senal: `Contiene ${evento.enlaces.length} enlace(s)`,
      texto: 'No abrir los enlaces. Si piden ingresar datos o credenciales, reportarlo a TI.',
      responsable: 'Todos', plazo: 'Inmediato',
    })
  }
  if (evento.archivos?.length > 0) {
    pasos.push({
      senal: `Contiene ${evento.archivos.length} adjunto(s)`,
      texto: 'No abrir los adjuntos hasta que TI los revise con antivirus.',
      responsable: 'TI', plazo: 'Mismo día',
    })
  }
  if (/(urgente|inmediat|hoy mismo|durante el dia de hoy|cuanto antes)/.test(texto)) {
    pasos.push({
      senal: 'Presión de urgencia',
      texto: 'La urgencia es una táctica común de fraude: no saltarse ninguna verificación por el apuro.',
      responsable: 'Todos', plazo: 'Inmediato',
    })
  }
  if (/(contrasena|credencial|usuario y clave|verificar su cuenta|iniciar sesion)/.test(texto)) {
    pasos.push({
      senal: 'Solicita credenciales',
      texto: 'Nunca enviar contraseñas. Si alguien ya las envió, cambiarlas de inmediato y avisar a TI.',
      responsable: 'TI', plazo: 'Inmediato',
    })
  }
  if (correlacion && c.clienteActivo === false) {
    pasos.push({
      senal: 'Cliente inactivo',
      texto: 'No procesar operaciones de un cliente inactivo; consultar a Riesgos.',
      responsable: 'Riesgos', plazo: 'Antes de aprobar',
    })
  }
  if (correlacion && ['AMBIGUO', 'SIN_CORRELACION'].includes(correlacion.estado)) {
    pasos.push({
      senal: correlacion.estado === 'AMBIGUO' ? 'Puede corresponder a varios clientes' : 'Cliente no identificado',
      texto: 'Identificar al cliente con su RUC antes de actuar sobre el correo.',
      responsable: 'Operaciones', plazo: 'Antes de actuar',
    })
  }
  return pasos
}
