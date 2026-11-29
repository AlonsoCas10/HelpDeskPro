import GhostLoading from '../GhostLoading'
import './ImpactoFinancieroPanel.css'

const formatearMontoImpacto = (valor, moneda) => {
  if (valor === null || valor === undefined) {
    return 'No estimable'
  }

  const monto = Number(valor)
  const texto = Number.isFinite(monto)
    ? monto.toLocaleString('es-PE', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })
    : String(valor)

  const simbolos = { PEN: 'S/', USD: 'US$', EUR: '€' }
  const simbolo = simbolos[String(moneda || '').toUpperCase()]
  if (simbolo) return `${simbolo} ${texto}`
  return moneda ? `${texto} ${moneda}` : texto
}

const formatearPorcentaje = (valor) =>
  valor == null
    ? 'No estimable'
    : `${(Number(valor) * 100).toLocaleString('es-PE', { maximumFractionDigits: 4 })} %`

// "montoSemanal=Data Helper; exposicionDirecta=Correo; ..." -> [["Volumen semanal", "Data Helper"], ...]
const NOMBRES_FUENTE = {
  cliente: 'Cliente',
  moneda: 'Moneda',
  montoSemanal: 'Volumen semanal',
  montoDiario: 'Volumen diario',
  diasOperativos: 'Días operativos',
  diasInterrupcion: 'Días de interrupción',
  comision: 'Comisión',
  exposicionDirecta: 'Exposición directa',
}

const ORDEN_FUENTES = Object.keys(NOMBRES_FUENTE)

const separarFuentes = (texto) => {
  if (!texto) return []
  return texto
    .split(/;\s*(?=[a-zA-Z]+=)/)
    .map((parte) => {
      const i = parte.indexOf('=')
      return i < 0 ? null : [parte.slice(0, i).trim(), parte.slice(i + 1).trim()]
    })
    .filter(Boolean)
    .sort((a, b) => ORDEN_FUENTES.indexOf(a[0]) - ORDEN_FUENTES.indexOf(b[0]))
    .map(([clave, valor]) => [NOMBRES_FUENTE[clave] || clave, valor])
}

const nombreConfiabilidad = (valor) => {
  const nombres = {
    CONFIRMADO_POR_CONTEXTO: 'Confirmado por contexto',
    REFERENCIAL: 'Referencial',
    NO_ESTIMABLE: 'No estimable',
  }

  return nombres[valor] || 'No estimable'
}

// Pestaña Impacto financiero del detalle de un evento.
function ImpactoFinancieroPanel({ impactoFinanciero, impactoFinancieroCargando, impactoFinancieroError }) {
  return (
    <div className="impacto-financiero">

      {impactoFinancieroCargando && (
        <div className="detalle-card impacto-estado" aria-busy="true">
          <h2>Impacto financiero</h2>
          <GhostLoading className="detalle-ghost-title" />
          <div className="detalle-ghost-grid">
            {Array.from({ length: 3 }, (_, indice) => (
              <GhostLoading className="detalle-ghost-line" key={indice} />
            ))}
          </div>
          <GhostLoading className="detalle-ghost-line" />
        </div>
      )}

      {!impactoFinancieroCargando && impactoFinancieroError && (
        <div className="detalle-card impacto-estado">
          <h2>Impacto financiero</h2>
          <p>{impactoFinancieroError}</p>
        </div>
      )}

      {!impactoFinancieroCargando && !impactoFinancieroError && impactoFinanciero && !impactoFinanciero.clienteId && (
        <div className="detalle-card impacto-estado">
          <h2>Impacto financiero no estimable</h2>
          <p>
            La correlación no identificó un cliente con confianza suficiente,
            así que no hay contexto de negocio para estimar el impacto.
          </p>
          <p className="impacto-aviso">
            Revisa la pestaña <strong>Contexto factoring</strong> para ver qué datos
            del correo se compararon. Un RUC del cliente o del deudor en el correo
            permite identificarlo.
          </p>
        </div>
      )}
      {!impactoFinancieroCargando && !impactoFinancieroError && impactoFinanciero && impactoFinanciero.clienteId && (() => {
        const f = impactoFinanciero
        const m = (v) => formatearMontoImpacto(v, f.moneda)
        const nivel = String(f.categoria || '')
          .normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
        const pasos = []
        if (f.montoSemanal != null && f.diasOperativos) {
          pasos.push(['Volumen diario', `${m(f.montoSemanal)} ÷ ${f.diasOperativos} días operativos`, m(f.montoDiario)])
        } else if (f.montoDiario != null) {
          pasos.push(['Volumen diario', 'Dato cargado en Data Helper', m(f.montoDiario)])
        }
        if (f.montoDiario != null && f.diasInterrupcion != null) {
          pasos.push(['Volumen afectado', `${m(f.montoDiario)} × ${f.diasInterrupcion} días de interrupción`, m(f.volumenPotencialAfectado)])
        }
        if (f.volumenPotencialAfectado != null && f.comision != null) {
          pasos.push(['Pérdida de ingresos', `${m(f.volumenPotencialAfectado)} × ${formatearPorcentaje(f.comision)} de comisión`, m(f.perdidaEstimadaIngresos)])
        }
        const fuentes = separarFuentes(f.fuentesCalculo)
        return (
          <div className="if">
            {/* Cabecera: categoría, cliente y confiabilidad */}
            <div className="detalle-card if-cabecera">
              <div className="if-categoria">
                <span className="ui-etiqueta">Impacto económico</span>
                <strong className={`ui-nivel ui-nivel-${nivel || 'ninguno'}`}>
                  {f.categoria || 'No estimable'}
                </strong>
                <span className="if-categoria-ayuda">
                  Frente al umbral relevante de la empresa.
                  No es el nivel de riesgo del correo.
                </span>
              </div>
              <div className="if-cliente">
                <span className="ui-etiqueta">Cliente</span>
                <strong>{f.razonSocialCliente}</strong>
                <span>RUC {f.rucCliente || 'No disponible'} · Moneda {f.moneda || 'No disponible'}</span>
              </div>
              <div className="if-confiabilidad">
                <span className="ui-etiqueta">Confiabilidad</span>
                <span>{nombreConfiabilidad(f.confiabilidadExposicion)}</span>
              </div>
            </div>

            {/* Tres cifras principales */}
            <div className="if-kpis">
              <div className="detalle-card if-kpi">
                <span className="ui-etiqueta">Exposición directa</span>
                <strong>{m(f.exposicionDirectaPotencial)}</strong>
                <span className="if-kpi-ayuda">
                  {f.exposicionDirectaPotencial == null
                    ? 'El correo no menciona un monto en la moneda del cliente'
                    : 'Monto mencionado en el correo'}
                </span>
              </div>
              <div className="detalle-card if-kpi">
                <span className="ui-etiqueta">Volumen afectado</span>
                <strong>{m(f.volumenPotencialAfectado)}</strong>
                <span className="if-kpi-ayuda">
                  Operaciones detenidas o retrasadas durante {f.diasInterrupcion ?? '—'} día(s)
                </span>
              </div>
              <div className="detalle-card if-kpi">
                <span className="ui-etiqueta">Pérdida de ingresos</span>
                <strong>{m(f.perdidaEstimadaIngresos)}</strong>
                <span className="if-kpi-ayuda">Comisión que se dejaría de cobrar</span>
              </div>
            </div>

            {/* Cálculo y datos usados */}
            <div className="if-detalle">
              <div className="detalle-card">
                <h2>Cómo se calculó</h2>
                {pasos.length > 0 ? (
                  <ol className="if-pasos">
                    {pasos.map(([titulo, formula, resultado]) => (
                      <li key={titulo}>
                        <div className="if-paso-linea">
                          <span className="if-paso-titulo">{titulo}</span>
                          <strong>{resultado}</strong>
                        </div>
                        <span className="if-paso-formula">{formula}</span>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="if-vacio">No hay datos suficientes para mostrar el cálculo.</p>
                )}
              </div>

              <div className="detalle-card">
                <h2>Datos del cliente usados</h2>
                <dl className="ui-datos">
                  <dt>Volumen semanal</dt><dd>{m(f.montoSemanal)}</dd>
                  <dt>Volumen diario</dt><dd>{m(f.montoDiario)}</dd>
                  <dt>Días operativos</dt><dd>{f.diasOperativos ?? 'No disponible'}</dd>
                  <dt>Días de interrupción</dt><dd>{f.diasInterrupcion ?? 'No disponible'}</dd>
                  <dt>Comisión</dt><dd>{formatearPorcentaje(f.comision)}</dd>
                </dl>
                {fuentes.length > 0 && (
                  <details className="if-fuentes">
                    <summary>Ver de dónde sale cada dato</summary>
                    <ul>
                      {fuentes.map(([dato, fuente]) => (
                        <li key={dato}><span>{dato}</span><span>{fuente}</span></li>
                      ))}
                    </ul>
                  </details>
                )}
              </div>
            </div>

            <p className="if-nota">
              Estimación potencial: no representa una pérdida confirmada.
              {f.fechaCalculo && ` Calculado el ${new Date(f.fechaCalculo).toLocaleString('es-PE')}.`}
            </p>
          </div>
        )
      })()}
    </div>
  )
}

export default ImpactoFinancieroPanel
