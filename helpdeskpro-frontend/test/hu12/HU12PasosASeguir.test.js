// HU12 — Detalle del evento y pasos a seguir.
//
// Cuando llega un correo sospechoso, la pestaña «Pasos a seguir» le dice al equipo qué hacer:
//   1) Pasos base según el nivel de riesgo (Bajo, Medio, Alto, Crítico).
//   2) Pasos extra según señales del correo (cambio de cuenta, urgencia, credenciales…)
//      y de la correlación (remitente no autorizado, monto fuera de lo habitual…).
//
// Se usa el ejecutor de pruebas que trae Node (node:test): no hace falta instalar nada.
// Ejecutar: npm test   (desde helpdeskpro-frontend)

import { describe, test } from 'node:test'
import assert from 'node:assert/strict'

import { PASOS_BASE, nivelDe, senalesDelCorreo } from '../../src/utils/pasosASeguir.js'

/** Nombres de las señales detectadas, para comparar fácil. */
const senales = (evento, correlacion) => senalesDelCorreo(evento, correlacion).map((p) => p.senal)

describe('HU12PasosASeguir', () => {
  test('HU12-CP-U-01 Un evento Crítico ordena detener los desembolsos de inmediato', () => {
    // Dado: un evento con Risk Score 90.
    const nivel = nivelDe({ riskScore: 90 })

    // Entonces: el primer paso es frenar el dinero, antes de investigar.
    assert.equal(nivel, 'critico')
    assert.match(PASOS_BASE[nivel].pasos[0].texto, /Detener de inmediato desembolsos/)
    assert.equal(PASOS_BASE[nivel].pasos[0].plazo, 'Inmediato')
  })

  test('HU12-CP-U-02 Los bordes de nivel coinciden con el resto del sistema (25 Medio, 50 Alto, 75 Crítico)', () => {
    // La especificación (RSK-04) y el backend usan: Bajo 0–24, Medio 25–49, Alto 50–74, Crítico 75–100.
    // Si aquí 75 fuera «Alto», un evento Crítico no recibiría la orden de detener los desembolsos.
    const casos = { 24: 'bajo', 25: 'medio', 49: 'medio', 50: 'alto', 74: 'alto', 75: 'critico' }
    for (const [puntaje, esperado] of Object.entries(casos)) {
      assert.equal(nivelDe({ riskScore: Number(puntaje) }), esperado, `con ${puntaje} puntos el nivel debe ser ${esperado}`)
    }
  })

  test('HU12-CP-U-03 Un evento sin puntaje ni clasificación no se presenta como riesgo Bajo', () => {
    // Si el evento aún no se evaluó, mostrarle los pasos de «Bajo» («seguir el flujo habitual»)
    // da una falsa sensación de seguridad. Debe quedar como «sin evaluar».
    assert.notEqual(nivelDe({}), 'bajo', 'un evento sin evaluar no debe recibir los pasos de riesgo Bajo')
  })

  test('HU12-CP-U-04 Si hay Risk Score, manda sobre una clasificación desactualizada', () => {
    // Dado: un evento con clasificación «Bajo» escrita a mano, pero con un Risk Score de 60.
    assert.equal(nivelDe({ riskScore: 60, clasificacion: 'Bajo' }), 'alto',
      'el puntaje calculado por el servidor tiene prioridad')
  })

  test('HU12-CP-U-05 Fraude de factura: pedir cambiar la cuenta con urgencia agrega dos pasos de alerta', () => {
    const evento = {
      asunto: 'URGENTE: cambio de cuenta bancaria',
      contenidoTexto: 'Por favor deposite hoy mismo en la nueva cuenta.',
    }

    const detectadas = senales(evento, null)

    assert.ok(detectadas.includes('Pide cambiar la cuenta bancaria'))
    assert.ok(detectadas.includes('Presión de urgencia'))
    // Y el paso concreto: no registrar la cuenta sin confirmación telefónica.
    const paso = senalesDelCorreo(evento, null).find((p) => p.senal === 'Pide cambiar la cuenta bancaria')
    assert.match(paso.texto, /confirmación telefónica/)
  })

  test('HU12-CP-U-06 Si la correlación detecta un remitente no autorizado, se trata como posible suplantación', () => {
    const correlacion = { estado: 'CORRELACIONADO', coincidencia: { correo: false, dominio: false } }

    const paso = senalesDelCorreo({ asunto: 'Actualización de datos' }, correlacion)
      .find((p) => p.senal === 'Remitente o dominio distinto al autorizado')

    assert.ok(paso, 'debe aparecer la señal de suplantación')
    assert.match(paso.texto, /responder solo al correo autorizado/)
  })

  test('HU12-CP-U-07 Pedir la contraseña (aunque venga sin tilde) agrega el paso de no enviar credenciales', () => {
    // «Contraseña», «contraseña» o «CONTRASENA»: la detección no depende de tildes ni mayúsculas.
    for (const asunto of ['Confirme su Contraseña', 'CONTRASENA vencida', 'Debe verificar su cuenta']) {
      assert.ok(senales({ asunto }, null).includes('Solicita credenciales'), `«${asunto}» pide credenciales`)
    }
  })

  test('HU12-CP-U-08 Un correo normal no genera pasos extra (sin ruido)', () => {
    // Si cada correo trajera alertas, el equipo dejaría de leerlas.
    const evento = { asunto: 'Factura de noviembre', contenidoTexto: 'Adjuntamos el detalle del mes.', enlaces: [], archivos: [] }
    const correlacion = { estado: 'CORRELACIONADO', coincidencia: { correo: true, dominio: true, monto: true, moneda: true, clienteActivo: true } }

    assert.deepEqual(senales(evento, correlacion), [])
  })

  test('HU12-CP-U-09 Si no se identificó al cliente, el primer paso es identificarlo por su RUC', () => {
    const paso = senalesDelCorreo({ asunto: 'Consulta' }, { estado: 'SIN_CORRELACION', coincidencia: {} })
      .find((p) => p.senal === 'Cliente no identificado')

    assert.ok(paso)
    assert.match(paso.texto, /RUC/)
  })
})
