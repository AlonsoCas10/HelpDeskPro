// Pestaña Resumen del detalle de un evento: cabecera con riesgo, datos del correo y registro de análisis y resultado.
function ResumenPanel({ eventoSeleccionado, registro }) {
  const { analisis, setAnalisis, analisisGuardados, setAnalisisGuardados, resultado, setResultado, resultadoGuardado, setResultadoGuardado } = registro

            const ev = eventoSeleccionado
            const score = ev.riskScore == null || ev.riskScore === '' ? null : Number(ev.riskScore)
            const nivel = score == null ? null
              : score <= 25 ? 'Bajo'
              : score <= 50 ? 'Medio'
              : score <= 75 ? 'Alto'
              : 'Crítico'
            const claseNivel = nivel ? nivel.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase() : 'ninguno'
            return (
            <div className="rs">
              {/* Cabecera: asunto, remitente y riesgo */}
              <div className="detalle-card rs-cabecera">
                <div className="rs-titulo">
                  <h2>{ev.asunto || 'Sin asunto'}</h2>
                  <p>
                    {ev.correoRemitente || 'Remitente no disponible'}
                    {ev.fechaHora && ` · ${new Date(ev.fechaHora).toLocaleString('es-PE')}`}
                  </p>
                </div>
                <div className="rs-riesgo">
                  <span className="ui-etiqueta">Risk Score</span>
                  <strong className="rs-score">
                    {score ?? '—'}<small>/100</small>
                  </strong>
                  <span className={`ui-nivel ui-nivel-${claseNivel}`}>
                    {nivel ? `Riesgo ${nivel.toLowerCase()}` : 'Sin evaluar'}
                  </span>
                </div>
              </div>

              <div className="rs-columnas">
                {/* Datos del correo */}
                <div className="detalle-card">
                  <h2>Información del correo</h2>
                  <dl className="ui-datos">
                    <dt>Remitente</dt><dd>{ev.correoRemitente || 'No disponible'}</dd>
                    <dt>Para</dt><dd>{ev.destinatario || 'No disponible'}</dd>
                    <dt>Fecha</dt>
                    <dd>{ev.fechaHora ? new Date(ev.fechaHora).toLocaleString('es-PE') : 'No disponible'}</dd>
                    <dt>Clasificación</dt><dd>{ev.clasificacion || 'No disponible'}</dd>
                    <dt>Código</dt><dd>{ev.codigo || 'No disponible'}</dd>
                    <dt>Adjuntos</dt><dd>{ev.archivos?.length ?? 0}</dd>
                    <dt>Enlaces</dt><dd>{ev.enlaces?.length ?? 0}</dd>
                  </dl>
                  <div className="rs-motivo">
<div className="motivo-container">

                <label htmlFor="motivo">
                  Motivo
                </label>

                <textarea
                  id="motivo"
                  placeholder="Escriba el motivo..."
                  rows="3"
                ></textarea>

                <button className="btn-guardar-motivo">
                  Guardar motivo
                </button>

              </div>
                  </div>
                </div>

                {/* Trabajo del analista */}
                <div className="detalle-card rs-analisis">
                  <h2>Resumen del análisis</h2>
{/* ÁREA PARA ESCRIBIR ANÁLISIS */}

<div className="analisis-input">

  <div className="analisis-icono">
    ✉
  </div>

  <textarea
    placeholder="Escriba su análisis..."
    rows="3"
    value={analisis}
    onChange={(e) => setAnalisis(e.target.value)}
  />

  <button
    type="button"
    className="btn-guardar-analisis"
    onClick={() => {

      if (analisis.trim() === "") {
        return
      }

      setAnalisisGuardados((anteriores) => [
        ...anteriores,
        analisis
      ])

      setAnalisis("")

    }}
  >
    Guardar
  </button>

</div>


{/* ANÁLISIS GUARDADOS */}

<div className="analisis-lista">

  {analisisGuardados.map((texto, index) => (

    <div
      className="analisis-guardado"
      key={index}
    >

      <div className="analisis-icono">
        ✉
      </div>

      <div className="analisis-texto">

        <strong>
          Análisis {index + 1}
        </strong>

        <p>
          {texto}
        </p>

      </div>

    </div>

  ))}

</div>

{/* RESULTADO */}

<div className="resultado-analisis">

  <h3>
    Resultado
  </h3>

  {!resultadoGuardado ? (

    <>
      <textarea
        placeholder="Escriba el resultado del análisis..."
        rows="4"
        value={resultado}
        onChange={(e) => setResultado(e.target.value)}
      ></textarea>

      <button
        type="button"
        className="btn-guardar-resultado"
        onClick={() => {

          if (resultado.trim() === "") {
            return
          }

          setResultadoGuardado(resultado)

        }}
      >
        Guardar resultado
      </button>
    </>

  ) : (

    <>

      {/* MISMO CUADRO DE TEXTO CON EL RESULTADO */}

      <textarea
        rows="4"
        value={resultadoGuardado}
        readOnly
      ></textarea>


      {/* MENSAJE DE GUARDADO */}

      <p className="mensaje-guardado">
        ✓ Resultado guardado
      </p>


      {/* OPCIONES */}

      <div className="resultado-acciones">

        <button
          type="button"
          className="btn-editar-resultado"
          onClick={() => {

            setResultado(resultadoGuardado)
            setResultadoGuardado("")

          }}
        >
          Editar
        </button>


        <button
          type="button"
          className="btn-borrar-resultado"
          onClick={() => {

            setResultado("")
            setResultadoGuardado("")

          }}
        >
          Borrar
        </button>

      </div>

    </>

  )}

</div>
                </div>
              </div>
            </div>
            )
}

export default ResumenPanel
