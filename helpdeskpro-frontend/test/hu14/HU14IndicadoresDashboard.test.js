// HU14 — Dashboard de indicadores.
//
// El Dashboard resume los eventos: cuántos hay de cada nivel, cuántos de alto riesgo y críticos,
// el puntaje promedio y los 5 más recientes. Si cuenta mal, el equipo prioriza mal.
//
// Niveles oficiales (RSK-04): Bajo 0–24, Medio 25–49, Alto 50–74, Crítico 75–100.
// Ejecutar: npm test   (desde helpdeskpro-frontend). Sin dependencias: usa node:test.

import { describe, test } from 'node:test'
import assert from 'node:assert/strict'

import { calcularIndicadores } from '../../src/utils/indicadoresDashboard.js'

/** Eventos con esos puntajes (y una fecha opcional). */
const conPuntajes = (...puntajes) => puntajes.map((riskScore, i) => ({ codigo: `INC-${i + 1}`, riskScore }))

describe('HU14IndicadoresDashboard', () => {
  test('HU14-CP-U-10 Cada evento cae en su nivel oficial, también en los bordes (24, 25, 50, 75)', () => {
    const { eventosPorClasificacion } = calcularIndicadores(conPuntajes(24, 25, 50, 75))

    // Un evento por nivel: 24 Bajo, 25 Medio, 50 Alto, 75 Crítico.
    assert.deepEqual(eventosPorClasificacion, { bajo: 1, medio: 1, alto: 1, critico: 1 })
  })

  test('HU14-CP-U-11 La tarjeta «alto riesgo» no cuenta otra vez a los Críticos', () => {
    // Dos Altos (60, 70) y un Crítico (90). Si «alto riesgo» dijera 3 y «críticos» 1,
    // el total parecería 4 eventos graves cuando son 3.
    const { eventosAltoRiesgo, eventosCriticos } = calcularIndicadores(conPuntajes(60, 70, 90))

    assert.equal(eventosCriticos, 1)
    assert.equal(eventosAltoRiesgo, 2, 'alto riesgo = solo los de nivel Alto')
  })

  test('HU14-CP-U-12 Un evento sin puntaje no se cuenta como Bajo', () => {
    // Contarlo como Bajo haría ver la situación más tranquila de lo que es.
    const { eventosPorClasificacion, totalEventosClasificados } =
      calcularIndicadores([{ codigo: 'INC-1', riskScore: null }, { codigo: 'INC-2', riskScore: '' }, { codigo: 'INC-3', riskScore: 10 }])

    assert.equal(eventosPorClasificacion.bajo, 1, 'solo el evento con 10 puntos es Bajo')
    assert.equal(totalEventosClasificados, 1)
  })

  test('HU14-CP-U-13 Los recientes son los 5 más nuevos, del más nuevo al más antiguo', () => {
    const eventos = ['2026-11-25', '2026-12-01', '2026-11-20', '2026-11-30', '2026-11-28', '2026-11-29']
      .map((fecha, i) => ({ codigo: `INC-${i + 1}`, fechaHora: `${fecha}T09:00:00` }))

    const { eventosRecientes } = calcularIndicadores(eventos)

    assert.deepEqual(eventosRecientes.map((e) => e.fechaHora.slice(0, 10)),
      ['2026-12-01', '2026-11-30', '2026-11-29', '2026-11-28', '2026-11-25'],
      'el del 20/11 (el más antiguo) queda fuera')
  })

  test('HU14-CP-U-14 Un evento sin fecha no aparece como el más reciente', () => {
    const { eventosRecientes } = calcularIndicadores([
      { codigo: 'SIN-FECHA' },
      { codigo: 'INC-2', fechaHora: '2026-12-01T09:00:00' },
    ])

    assert.equal(eventosRecientes[0].codigo, 'INC-2')
  })

  test('HU14-CP-U-15 Los porcentajes de la distribución suman 100 %', () => {
    const { porcentajesRiesgo } = calcularIndicadores(conPuntajes(5, 30, 30, 60, 90, 95, 10))
    const suma = Object.values(porcentajesRiesgo).reduce((a, b) => a + b, 0)

    assert.ok(Math.abs(suma - 100) < 1e-9, `suman ${suma}`)
  })

  test('HU14-CP-U-16 Sin eventos, todo queda en cero y el promedio no se inventa', () => {
    // Sin eventos no se puede dividir: el promedio queda vacío, no «NaN» ni 0.
    const r = calcularIndicadores([])

    assert.equal(r.eventosAltoRiesgo, 0)
    assert.equal(r.eventosCriticos, 0)
    assert.equal(r.riskScoreGeneral, null)
    assert.deepEqual(r.porcentajesRiesgo, { bajo: 0, medio: 0, alto: 0, critico: 0 })
  })

  test('HU14-CP-U-17 Un puntaje fuera de rango (150 o -5) se ignora en la distribución', () => {
    const { eventosPorClasificacion, riskScoreGeneral } = calcularIndicadores(conPuntajes(150, -5, 40))

    assert.deepEqual(eventosPorClasificacion, { bajo: 0, medio: 1, alto: 0, critico: 0 })
    assert.equal(riskScoreGeneral, 40, 'el promedio solo usa puntajes válidos')
  })
})
