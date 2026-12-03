// Indicadores del Dashboard (HU14), sin React: se pueden probar con node --test.
// Recibe la lista de eventos y devuelve los conteos, porcentajes, promedio y recientes.

export function calcularIndicadores(eventos) {
  const eventosAltoRiesgo = eventos.filter((evento) => {
  const score = Number(evento.riskScore)

  return evento.riskScore != null &&
    Number.isFinite(score) &&
    score >= 51 &&
    score <= 100
}).length

const eventosCriticos = eventos.filter((evento) => {
  const score = Number(evento.riskScore)

  return evento.riskScore != null &&
    Number.isFinite(score) &&
    score >= 76 &&
    score <= 100
}).length

const scoresValidos = eventos
  .filter((evento) => {
    const score = Number(evento.riskScore)

    return evento.riskScore != null &&
      evento.riskScore !== "" &&
      Number.isFinite(score) &&
      score >= 0 &&
      score <= 100
  })
  .map((evento) => Number(evento.riskScore))

const riskScoreGeneral = scoresValidos.length > 0
  ? Math.round(
      scoresValidos.reduce((total, score) => total + score, 0) /
      scoresValidos.length
    )
  : null

  const eventosPorClasificacion = {
  bajo: 0,
  medio: 0,
  alto: 0,
  critico: 0
}

eventos.forEach((evento) => {
  if (evento.riskScore == null || evento.riskScore === "") {
    return
  }

  const score = Number(evento.riskScore)

  if (!Number.isFinite(score) || score < 0 || score > 100) {
    return
  }

  if (score <= 25) {
    eventosPorClasificacion.bajo++
  } else if (score <= 50) {
    eventosPorClasificacion.medio++
  } else if (score <= 75) {
    eventosPorClasificacion.alto++
  } else {
    eventosPorClasificacion.critico++
  }
})


const totalEventosClasificados = Object.values(
  eventosPorClasificacion
).reduce((total, cantidad) => total + cantidad, 0)

const porcentajesRiesgo = {
  bajo: totalEventosClasificados > 0
    ? (eventosPorClasificacion.bajo / totalEventosClasificados) * 100
    : 0,

  medio: totalEventosClasificados > 0
    ? (eventosPorClasificacion.medio / totalEventosClasificados) * 100
    : 0,

  alto: totalEventosClasificados > 0
    ? (eventosPorClasificacion.alto / totalEventosClasificados) * 100
    : 0,

  critico: totalEventosClasificados > 0
    ? (eventosPorClasificacion.critico / totalEventosClasificados) * 100
    : 0
}


const eventosRecientes = [...eventos]
  .sort((a, b) => {
    const fechaA = a.fechaHora
      ? new Date(a.fechaHora).getTime()
      : 0

    const fechaB = b.fechaHora
      ? new Date(b.fechaHora).getTime()
      : 0

    const tiempoA = Number.isFinite(fechaA) ? fechaA : 0
    const tiempoB = Number.isFinite(fechaB) ? fechaB : 0

    return tiempoB - tiempoA
  })
  .slice(0, 5)

  return { eventosAltoRiesgo, eventosCriticos, scoresValidos, riskScoreGeneral, eventosPorClasificacion, totalEventosClasificados, porcentajesRiesgo, eventosRecientes }
}
