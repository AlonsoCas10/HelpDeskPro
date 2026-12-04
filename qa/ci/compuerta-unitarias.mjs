// Compuerta de calidad de las pruebas unitarias.
//
// Compara las pruebas que fallaron (informes de Surefire) con qa/ci/fallas-conocidas.txt:
//   - Falla nueva (no está en la lista)        → regresión: el CI falla.
//   - Falla conocida que ahora pasa            → posible corrección: el CI falla para que se
//                                                actualice la lista y se cierre el hallazgo.
//   - Falla conocida que sigue fallando         → esperado: el CI pasa.
//
// Lee informes JUnit (TEST-*.xml) de Maven/Surefire (backend) o de node --test (frontend).
// Uso local (después de ./mvnw test):
//   node qa/ci/compuerta-unitarias.mjs helpdeskpro-backend/target/surefire-reports

import { readdir, readFile, appendFile } from 'node:fs/promises'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const carpeta = process.argv[2] ?? 'helpdeskpro-backend/target/surefire-reports'
const lista = join(dirname(fileURLToPath(import.meta.url)), 'fallas-conocidas.txt')

// Fallas conocidas: "Clase#metodo | caso | hallazgo"
const conocidas = new Map()
for (const linea of (await readFile(lista, 'utf8')).split('\n')) {
  if (!linea.trim() || linea.startsWith('#')) continue
  const [prueba, caso, hallazgo] = linea.split('|').map((p) => p.trim())
  conocidas.set(prueba, { caso, hallazgo })
}

// Resultados reales
const resultados = new Map() // prueba → 'pasa' | 'falla'
let archivos
try {
  archivos = (await readdir(carpeta)).filter((f) => f.startsWith('TEST-') && f.endsWith('.xml'))
} catch {
  console.error(`No existe ${carpeta}: ¿se ejecutaron las pruebas?`)
  process.exit(2)
}
if (archivos.length === 0) {
  console.error(`No hay informes de pruebas en ${carpeta}.`)
  process.exit(2)
}
for (const archivo of archivos) {
  const xml = await readFile(join(carpeta, archivo), 'utf8')
  // Cada <testsuite> agrupa sus casos. Maven (JUnit) pone la clase Java en «classname»;
  // node --test pone siempre classname="test", así que ahí se usa el nombre del describe
  // como clase y el ID del caso (primera palabra del nombre, p. ej. HU12-CP-U-03) como método.
  for (const [, suite, contenido] of xml.matchAll(/<testsuite\b[^>]*?\bname="([^"]*)"[^>]*>([\s\S]*?)<\/testsuite>/g)) {
    const casos = contenido.matchAll(/<testcase name="([^"]+)"[^>]*?classname="([^"]+)"[^>]*?(?:\/>|>([\s\S]*?)<\/testcase>)/g)
    for (const [, nombre, clase, cuerpo = ''] of casos) {
      const prueba = clase === 'test'
        ? `${suite}#${nombre.split(' ')[0]}`
        : `${clase.split('.').pop()}#${nombre}`
      resultados.set(prueba, /<(failure|error)\b/.test(cuerpo) ? 'falla' : 'pasa')
    }
  }
}

const nuevas = [...resultados].filter(([p, r]) => r === 'falla' && !conocidas.has(p)).map(([p]) => p)
const corregidas = [...conocidas.keys()].filter((p) => resultados.get(p) === 'pasa')
// Solo se exige que estén las pruebas de las clases que corrieron en este informe
// (el backend y el frontend se revisan en trabajos separados del CI).
const clasesEjecutadas = new Set([...resultados.keys()].map((p) => p.split('#')[0]))
const ausentes = [...conocidas.keys()].filter((p) => clasesEjecutadas.has(p.split('#')[0]) && !resultados.has(p))
const esperadas = [...conocidas.keys()].filter((p) => resultados.get(p) === 'falla')
const pasan = [...resultados.values()].filter((r) => r === 'pasa').length

// Resumen (consola y, en GitHub Actions, la página de la ejecución)
const filas = (pruebas, estado) =>
  pruebas.map((p) => `| ${estado} | \`${p}\` | ${conocidas.get(p)?.caso ?? '—'} | ${conocidas.get(p)?.hallazgo ?? '—'} |`)
const md = [
  '## Compuerta de pruebas unitarias',
  '',
  `**${resultados.size}** pruebas: **${pasan}** pasan, **${esperadas.length}** fallas conocidas, ` +
    `**${nuevas.length}** regresiones, **${corregidas.length}** posibles correcciones.`,
  '',
  '| Estado | Prueba | Caso | Hallazgo |',
  '|---|---|---|---|',
  ...filas(nuevas, '🔴 Regresión'),
  ...filas(corregidas, '🟢 Ahora pasa'),
  ...filas(ausentes, '⚪ No se ejecutó'),
  ...filas(esperadas, '🟡 Falla conocida'),
  '',
].join('\n')
console.log(md)
if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, md)

if (nuevas.length) console.error(`\n✖ ${nuevas.length} regresión(es): pruebas que fallan y no están en fallas-conocidas.txt.`)
if (corregidas.length) console.error(`\n✖ ${corregidas.length} falla(s) conocida(s) ahora pasan: verificar, cerrar el hallazgo y quitarlas de fallas-conocidas.txt.`)
if (ausentes.length) console.error(`\n✖ ${ausentes.length} prueba(s) de la lista no se ejecutaron: ¿se renombraron o eliminaron?`)
process.exit(nuevas.length || corregidas.length || ausentes.length ? 1 : 0)
