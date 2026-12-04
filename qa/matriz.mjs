// Genera la matriz nivel × tipo de todos los casos de prueba, leyendo los CSV de qa/.
//
//   node qa/matriz.mjs
//
// Nivel: la letra del id del caso (U = componente, A = integración/API, E = sistema).
// Tipo:  la categoría del criterio de aceptación al que pertenece el caso.
// Imprime la tabla en markdown, lista para pegar en el reporte.

import { readdir, readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { leerCsv } from './comun.mjs'

const QA = dirname(fileURLToPath(import.meta.url))
const NIVELES = { U: 'Componente (U)', A: 'Integración / API (A)', E: 'Sistema (E)' }
const TIPOS = ['funcionalidad', 'fiabilidad', 'seguridad', 'rendimiento', 'usabilidad']

const cuenta = {}
const resultados = {}
const problemas = []

const historias = (await readdir(QA)).filter((d) => /^HU\d{2}$/.test(d)).sort()

for (const hu of historias) {
  const leer = async (sufijo) => leerCsv(await readFile(join(QA, hu, `${hu}_${sufijo}.csv`), 'utf8').catch(() => ''))
  const criterios = await leer('CriteriosAceptacion')
  const casos = await leer('CasosPrueba')

  const iCat = criterios.cabecera.indexOf('categoria')
  const categoria = Object.fromEntries(criterios.filas.map((f) => [f[0], f[iCat]?.trim().toLowerCase()]))
  const iCrit = casos.cabecera.indexOf('criterio_aceptacion')
  const iRes = casos.cabecera.indexOf('resultado')

  for (const f of casos.filas) {
    const nivel = f[0].match(/-CP-([A-Z])-/)?.[1]
    const tipo = categoria[f[iCrit]]
    if (!NIVELES[nivel]) { problemas.push(`${f[0]}: nivel desconocido`); continue }
    if (!TIPOS.includes(tipo)) { problemas.push(`${f[0]}: el criterio ${f[iCrit]} no tiene categoría válida (${tipo ?? 'no existe'})`); continue }
    cuenta[nivel] ??= {}
    cuenta[nivel][tipo] = (cuenta[nivel][tipo] ?? 0) + 1
    const res = f[iRes]?.trim() || 'pendiente'
    resultados[res] = (resultados[res] ?? 0) + 1
  }
}

const titulo = (t) => t[0].toUpperCase() + t.slice(1)
const total = (n) => TIPOS.reduce((s, t) => s + (cuenta[n]?.[t] ?? 0), 0)
const totalTipo = (t) => Object.keys(NIVELES).reduce((s, n) => s + (cuenta[n]?.[t] ?? 0), 0)
const totalGeneral = Object.keys(NIVELES).reduce((s, n) => s + total(n), 0)

console.log(`| Nivel \\ Tipo | ${TIPOS.map(titulo).join(' | ')} | Total |`)
console.log(`|---|${TIPOS.map(() => '---:').join('|')}|---:|`)
for (const [n, nombre] of Object.entries(NIVELES)) {
  console.log(`| ${nombre} | ${TIPOS.map((t) => cuenta[n]?.[t] ?? 0).join(' | ')} | ${total(n)} |`)
}
console.log(`| **Total** | ${TIPOS.map((t) => `**${totalTipo(t)}**`).join(' | ')} | **${totalGeneral}** |`)

console.log('\nResultado registrado en los CSV:')
for (const [r, c] of Object.entries(resultados).sort((a, b) => b[1] - a[1])) console.log(`- ${r}: ${c}`)

if (problemas.length) {
  console.log('\nCasos que no entran en la matriz (corregir el CSV):')
  for (const p of problemas) console.log(`- ${p}`)
  process.exitCode = 1
}
