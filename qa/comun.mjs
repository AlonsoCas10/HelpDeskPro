// Funciones comunes de los scripts de QA: resultado, evidencia y CSV.
// Regla del flujo: nada de lo que se imprime lleva tokens, contraseñas ni cuerpos de respuesta.

export const PASO = 'pasó'
export const FALLO = 'falló'
export const BLOQUEADO = 'bloqueado'

// ---------- Evidencia ----------

// Agrega una ejecución al final de qa/HUnn/evidencia/HUnn_evidencia.txt.
// Lo que se guarda es lo mismo que se imprime: sin tokens, contraseñas ni cuerpos de respuesta.
export async function guardarEvidencia(historia, { nivel, comando, version, quien, lineas }) {
  const { mkdir, appendFile } = await import('node:fs/promises')
  const { dirname, join } = await import('node:path')
  const { fileURLToPath } = await import('node:url')

  const carpeta = join(dirname(fileURLToPath(import.meta.url)), historia, 'evidencia')
  await mkdir(carpeta, { recursive: true })
  const ahora = new Date().toLocaleString('sv-SE', { timeZone: 'America/Lima' }).slice(0, 16)
  const bloque = [
    '='.repeat(72),
    `${nivel} · ${ahora} (hora de Perú)`,
    `Comando: ${comando}`,
    `Versión probada: ${version} · Quién: ${quien || 'sin indicar'}`,
    '-'.repeat(72),
    ...lineas,
    '',
  ].join('\n')
  const ruta = join(carpeta, `${historia}_evidencia.txt`)
  await appendFile(ruta, bloque + '\n', 'utf8')
  return ruta
}

export function versionProbada(cwd) {
  return import('node:child_process').then(({ execFileSync }) =>
    execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd }).toString().trim())
}

// Escribe resultado, fecha, version_probada y quien en HUnn_CasosPrueba.csv.
// La columna hallazgo no se toca: la llena QA.
export async function anotarCasos(historia, resultados, version, quien) {
  const { readFile, writeFile } = await import('node:fs/promises')
  const { dirname, join } = await import('node:path')
  const { fileURLToPath } = await import('node:url')

  const ruta = join(dirname(fileURLToPath(import.meta.url)), historia, `${historia}_CasosPrueba.csv`)
  const csv = leerCsv(await readFile(ruta, 'utf8'))
  for (const columna of ['resultado', 'fecha', 'hallazgo', 'version_probada', 'quien']) {
    if (!csv.cabecera.includes(columna)) csv.cabecera.push(columna)
  }
  const col = Object.fromEntries(csv.cabecera.map((c, i) => [c, i]))
  const fecha = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Lima' })
  for (const fila of csv.filas) {
    while (fila.length < csv.cabecera.length) fila.push('')
    const r = resultados.find((x) => x.id === fila[col.id])
    if (!r) continue
    fila[col.resultado] = r.resultado
    fila[col.fecha] = fecha
    fila[col.version_probada] = version
    fila[col.quien] = quien
  }
  await writeFile(ruta, escribirCsv(csv), 'utf8')
}

export function validarQuien() {
  const quien = process.env.QA_QUIEN?.trim()
  return ['Alejandra', 'Judiht'].includes(quien) ? quien : null
}

// ---------- CSV ----------

export function leerCsv(texto) {
  const filas = []
  let fila = []
  let campo = ''
  let entreComillas = false
  const t = texto.replace(/^﻿/, '')

  for (let i = 0; i < t.length; i++) {
    const c = t[i]
    if (entreComillas) {
      if (c === '"' && t[i + 1] === '"') { campo += '"'; i++ }
      else if (c === '"') entreComillas = false
      else campo += c
    } else if (c === '"') entreComillas = true
    else if (c === ',') { fila.push(campo); campo = '' }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && t[i + 1] === '\n') i++
      fila.push(campo); filas.push(fila); fila = []; campo = ''
    } else campo += c
  }
  if (campo !== '' || fila.length) { fila.push(campo); filas.push(fila) }

  const [cabecera = [], ...resto] = filas
  return { cabecera, filas: resto.filter((f) => f.some((v) => v !== '')) }
}

export function escribirCsv({ cabecera, filas }) {
  const celda = (v = '') => (/[",\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v)
  const lineas = [cabecera, ...filas].map((f) => f.map(celda).join(','))
  return '﻿' + lineas.join('\n') + '\n'
}
