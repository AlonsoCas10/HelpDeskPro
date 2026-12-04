import GhostLoading from '../GhostLoading'
import './ContextoFactoringPanel.css'

const nombresEstadoCorrelacion = {
  CORRELACIONADO: 'Correlacionado',
  PARCIAL: 'Parcial',
  AMBIGUO: 'Ambiguo',
  SIN_CORRELACION: 'Sin correlación',
}

const nombresConfianzaCorrelacion = {
  ALTA: 'Alta',
  MEDIA: 'Media',
  BAJA: 'Baja',
  NO_DETERMINADA: 'No determinada',
}

const criteriosCorrelacion = [
  { campo: 'correo', nombre: 'Correo autorizado' },
  { campo: 'dominio', nombre: 'Dominio autorizado' },
  { campo: 'ruc', nombre: 'RUC de cliente o deudor' },
  { campo: 'razonSocial', nombre: 'Razón social' },
  { campo: 'clienteDeudor', nombre: 'Relación cliente-deudor' },
  { campo: 'monto', nombre: 'Monto dentro del máximo habitual' },
  { campo: 'moneda', nombre: 'Moneda habitual' },
  { campo: 'clienteActivo', nombre: 'Cliente activo' },
  { campo: 'clienteUnico', nombre: 'Cliente único' },
]

const estadoCriterioCorrelacion = (valor) => {
  if (valor === true) return 'Coincide'
  if (valor === false) return 'Inconsistente'
  return 'No evaluable'
}

// Pestaña Contexto factoring del detalle de un evento: resultado de la correlación con el contexto del negocio.
function ContextoFactoringPanel({ correlacion, correlacionCargando, correlacionError }) {
  return (
    <section className="correlacion-panel" aria-live="polite">
      {correlacionCargando && (
        <div className="detalle-card correlacion-mensaje" aria-busy="true">
          <h2>Contexto factoring</h2>
          <div className="detalle-ghost-grid">
            {Array.from({ length: 3 }, (_, indice) => (
              <GhostLoading className="detalle-ghost-line" key={indice} />
            ))}
          </div>
          <GhostLoading className="detalle-ghost-line" />
          <GhostLoading className="detalle-ghost-line detalle-ghost-line-corta" />
        </div>
      )}

      {!correlacionCargando && correlacionError && (
        <div className="detalle-card correlacion-mensaje" role="alert">
          <h2>Contexto factoring</h2>
          <p>{correlacionError}</p>
        </div>
      )}

      {!correlacionCargando && !correlacionError && !correlacion && (
        <div className="detalle-card correlacion-mensaje">
          <h2>Contexto factoring</h2>
          <p>No hay un resultado de correlación disponible para este evento.</p>
        </div>
      )}

      {!correlacionCargando && !correlacionError && correlacion && (
        <>
          <div className="detalle-card correlacion-resumen">
            <div className="correlacion-estado-linea">
              <div>
                <span className="correlacion-etiqueta">Estado</span>
                <h2>
                  {nombresEstadoCorrelacion[correlacion.estado] || correlacion.estado}
                </h2>
              </div>
              <div className={`correlacion-estado correlacion-estado-${String(correlacion.estado || '').toLowerCase()}`}>
                {nombresConfianzaCorrelacion[correlacion.nivelConfianza] || 'No determinada'}
                <small>Confianza</small>
              </div>
            </div>

            <div className="correlacion-entidades">
              <div>
                <span>Cliente relacionado</span>
                <strong>{correlacion.clienteRazonSocial || 'No identificado'}</strong>
                {correlacion.clienteId != null && <small>ID {correlacion.clienteId}</small>}
              </div>
              <div>
                <span>Deudor relacionado</span>
                <strong>{correlacion.deudorRazonSocial || 'No identificado'}</strong>
                {correlacion.deudorId != null && <small>ID {correlacion.deudorId}</small>}
              </div>
              <div>
                <span>Calculado</span>
                <strong>
                  {correlacion.fecha
                    ? new Date(correlacion.fecha).toLocaleString('es-PE')
                    : 'No disponible'}
                </strong>
              </div>
            </div>
          </div>

          <div className="detalle-card correlacion-criterios">
            <h2>Comparación con el contexto</h2>
            <div className="correlacion-tabla-contenedor">
              <table className="correlacion-tabla">
                <thead>
                  <tr>
                    <th>Criterio</th>
                    <th>Resultado</th>
                  </tr>
                </thead>
                <tbody>
                  {criteriosCorrelacion.map(({ campo, nombre }) => {
                    const valor = correlacion.coincidencia?.[campo]
                    const resultadoCriterio = estadoCriterioCorrelacion(valor)
                    const claseResultado = valor === true
                      ? 'coincide'
                      : valor === false
                        ? 'inconsistente'
                        : 'no-evaluable'

                    return (
                      <tr key={campo}>
                        <th scope="row">{nombre}</th>
                        <td>
                          <span className={`correlacion-resultado correlacion-resultado-${claseResultado}`}>
                            {resultadoCriterio}
                          </span>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="detalle-card correlacion-inconsistencias">
            <h2>Inconsistencias detectadas</h2>
            {criteriosCorrelacion.some(({ campo }) => correlacion.coincidencia?.[campo] === false) ? (
              <ul>
                {criteriosCorrelacion
                  .filter(({ campo }) => correlacion.coincidencia?.[campo] === false)
                  .map(({ campo, nombre }) => <li key={campo}>{nombre}</li>)}
              </ul>
            ) : criteriosCorrelacion.some(({ campo }) => correlacion.coincidencia?.[campo] != null) ? (
              <p>No se detectaron inconsistencias en los criterios evaluados.</p>
            ) : (
              <p>No hay información suficiente para evaluar inconsistencias.</p>
            )}
          </div>
        </>
      )}
    </section>
  )
}

export default ContextoFactoringPanel
