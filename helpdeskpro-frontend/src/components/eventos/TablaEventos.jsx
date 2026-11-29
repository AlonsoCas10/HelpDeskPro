import GhostLoading from '../GhostLoading'

// Tabla del listado de eventos. Al elegir un evento se abre su detalle.
function TablaEventos({ eventosCargando, eventosFiltrados, setEventoSeleccionado, setVista }) {
  return (
    <div
      className="tabla-eventos-container"
      aria-busy={eventosCargando}
      aria-label={eventosCargando ? 'Cargando eventos' : undefined}
    >

      <table className="tabla-eventos">


        {/* CABECERA */}

        <thead>

          <tr>

            <th>
              Identificación
            </th>

            <th>Remitente</th>

            <th>
              Destinatario
            </th>

            <th>
              Asunto
            </th>

            <th>
              Clasificación
            </th>

            <th>
              Risk Score
            </th>

            <th>
              Fecha y hora
            </th>

            <th className="col-detalle">
              Detalle
            </th>

          </tr>

        </thead>


        {/* DATOS */}

        <tbody>

          {eventosCargando && Array.from({ length: 5 }, (_, fila) => (
            <tr key={`cargando-${fila}`} aria-hidden="true">
              {Array.from({ length: 8 }, (_, columna) => (
                <td key={columna}>
                  <GhostLoading className="tabla-ghost-cell" />
                </td>
              ))}
            </tr>
          ))}

          {!eventosCargando && eventosFiltrados.map((evento) => (

            <tr
              key={evento.id}
              className="fila-evento"
              title="Ver detalle"
              onClick={() => {
                setEventoSeleccionado(evento)
                setVista("detalle")
              }}
            >


              <td>
                {evento.codigo}
              </td>


              <td className="celda-truncada" title={evento.correoRemitente}>
                {evento.correoRemitente}
              </td>


              <td className="celda-truncada" title={evento.destinatario}>
                {evento.destinatario}
              </td>


              <td className="celda-truncada celda-asunto" title={evento.asunto}>
                {evento.asunto}
              </td>


              <td>
                {evento.clasificacion}
              </td>


              <td>
                {evento.riskScore}
              </td>



              <td>
                {evento.fechaHora}
              </td>


              {/* BOTÓN DETALLE */}

              <td>

                <button
                  className="btn-detalle"
                  onClick={(e) => {
                    e.stopPropagation()
                    setEventoSeleccionado(evento)
                    setVista("detalle")
                  }}
                >
                  Ver Detalle
                </button>

              </td>


            </tr>

          ))}

          {!eventosCargando && eventosFiltrados.length === 0 && (
            <tr>
              <td className="tabla-vacia" colSpan={8}>
                No hay eventos registrados.
              </td>
            </tr>
          )}

        </tbody>

      </table>

    </div>
  )
}

export default TablaEventos
