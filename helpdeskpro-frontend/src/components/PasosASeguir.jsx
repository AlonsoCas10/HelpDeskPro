import { useState } from 'react'
import './PasosASeguir.css'
import { PASOS_BASE, NOMBRE_NIVEL, nivelDe, senalesDelCorreo } from '../utils/pasosASeguir'

// Pasos a seguir: simulación basada en reglas. La lógica está en utils/pasosASeguir.js.
// No se guarda nada: las casillas marcadas se pierden al cambiar de evento.

export default function PasosASeguir({ evento, correlacion, correlacionCargando }) {
  const [hechos, setHechos] = useState({})
  const nivel = nivelDe(evento)
  const base = PASOS_BASE[nivel]
  const adicionales = senalesDelCorreo(evento, correlacion)

  const todos = [
    ...adicionales.map((p) => ({ ...p, id: `s-${p.senal}` })),
    ...base.pasos.map((p) => ({ ...p, id: `b-${p.texto}` })),
  ]
  const completados = todos.filter((p) => hechos[`${evento.id}:${p.id}`]).length

  const casilla = (paso) => {
    const clave = `${evento.id}:${paso.id}`
    return (
      <li className={`paso-item ${hechos[clave] ? 'paso-hecho' : ''}`} key={paso.id}>
        <label>
          <input
            type="checkbox"
            checked={!!hechos[clave]}
            onChange={() => setHechos((h) => ({ ...h, [clave]: !h[clave] }))}
          />
          <span className="paso-texto">
            {paso.senal && <span className="paso-senal">{paso.senal}</span>}
            {paso.texto}
          </span>
        </label>
        <span className="paso-meta">
          <span>{paso.responsable}</span>
          <span className="paso-plazo">{paso.plazo}</span>
        </span>
      </li>
    )
  }

  return (
    <div className="pasos-seguir">
      <div className="detalle-card pasos-cabecera">
        <div>
          <span className="ui-etiqueta">Nivel de riesgo</span>
          <strong className={`pasos-nivel ui-nivel ui-nivel-${nivel}`}>{NOMBRE_NIVEL[nivel]}</strong>
        </div>
        <p>{base.resumen}</p>
        <span className="pasos-progreso">
          {completados} de {todos.length} pasos completados
        </span>
      </div>

      {adicionales.length > 0 && (
        <div className="detalle-card">
          <h2>Por las señales de este correo</h2>
          <ul className="pasos-lista">{adicionales.map((p) => casilla({ ...p, id: `s-${p.senal}` }))}</ul>
        </div>
      )}
      {correlacionCargando && (
        <p className="pasos-nota">Revisando el contexto factoring para sugerir más pasos…</p>
      )}

      <div className="detalle-card">
        <h2>Procedimiento para riesgo {NOMBRE_NIVEL[nivel].toLowerCase()}</h2>
        <ul className="pasos-lista">{base.pasos.map((p) => casilla({ ...p, id: `b-${p.texto}` }))}</ul>
      </div>

      <p className="pasos-nota">
        Pasos sugeridos automáticamente según el nivel de riesgo y las señales del correo.
        La decisión final corresponde al equipo responsable.
      </p>
    </div>
  )
}
