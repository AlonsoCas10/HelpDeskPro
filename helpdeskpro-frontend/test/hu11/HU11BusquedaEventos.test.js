// HU11 — Listado y búsqueda de eventos.
//
// El analista escribe en el buscador y la lista se reduce a los eventos que coinciden.
// Se busca en: código del incidente, remitente, destinatario, asunto y nombre de los adjuntos.
//
// Ejecutar: npm test   (desde helpdeskpro-frontend). Sin dependencias: usa node:test.

import { describe, test } from 'node:test'
import assert from 'node:assert/strict'

import { filtrarEventos } from '../../src/utils/filtrarEventos.js'

const EVENTOS = [
  { codigo: 'INC-041', correoRemitente: 'pagos@empresaabc.com', destinatario: 'operaciones@factoring.pe', asunto: 'Factura de noviembre', archivos: [{ nombre: 'F001-123.pdf' }] },
  { codigo: 'INC-042', correoRemitente: 'tesoreria@abc-pagos.com', destinatario: 'finanzas@factoring.pe', asunto: 'URGENTE: cambio de cuenta bancaria', archivos: [{ nombre: 'factura.pdf.exe' }] },
  { codigo: 'INC-043', correoRemitente: 'alertas@bcp-seguridad.xyz', destinatario: 'operaciones@factoring.pe', asunto: 'Facturación pendiente', archivos: [] },
]

/** Códigos de los eventos que quedan en la lista. */
const buscar = (texto, eventos = EVENTOS) => filtrarEventos(eventos, texto).map((e) => e.codigo)

describe('HU11BusquedaEventos', () => {
  test('HU11-CP-U-12 Se encuentra un incidente por su código', () => {
    assert.deepEqual(buscar('INC-042'), ['INC-042'])
  })

  test('HU11-CP-U-13 La búsqueda no distingue mayúsculas (FACTURA = factura)', () => {
    assert.deepEqual(buscar('FACTURA'), ['INC-041', 'INC-042', 'INC-043'],
      'encuentra «Factura de noviembre», el adjunto «factura.pdf.exe» y «Facturación pendiente»')
  })

  test('HU11-CP-U-14 Se encuentra un evento por el nombre de su adjunto (factura.pdf.exe)', () => {
    // Útil cuando TI avisa: «¿quién recibió factura.pdf.exe?».
    assert.deepEqual(buscar('.pdf.exe'), ['INC-042'])
  })

  test('HU11-CP-U-15 Buscar por el dominio de un atacante muestra todos sus correos', () => {
    // Si se confirma que abc-pagos.com es un dominio falso, el analista necesita ver todos sus correos.
    assert.deepEqual(buscar('abc-pagos.com'), ['INC-042'])
  })

  test('HU11-CP-U-16 Con el buscador vacío se muestran todos los eventos', () => {
    assert.deepEqual(buscar(''), ['INC-041', 'INC-042', 'INC-043'])
  })

  test('HU11-CP-U-17 Si nada coincide, la lista queda vacía (sin errores)', () => {
    assert.deepEqual(buscar('no-existe-xyz'), [])
  })

  test('HU11-CP-U-18 Un evento con datos faltantes no rompe la búsqueda', () => {
    // Los correos de Gmail pueden llegar sin asunto, sin destinatario o sin adjuntos.
    const incompletos = [{ codigo: 'INC-050' }, { codigo: 'INC-051', asunto: null, archivos: null }]
    assert.deepEqual(buscar('INC-05', incompletos), ['INC-050', 'INC-051'])
  })

  test('HU11-CP-U-19 Buscar sin tilde encuentra el texto con tilde (facturacion → Facturación)', () => {
    // En el teclado es común escribir sin tildes. Si no se ignoran, «facturacion» no encuentra
    // «Facturación pendiente» y el analista cree que ese correo no existe.
    assert.deepEqual(buscar('facturacion'), ['INC-043'])
  })
})
