// Pestaña Archivos adjuntos y enlaces del detalle de un evento.
function AdjuntosEnlacesPanel({ eventoSeleccionado }) {
  return (
    <div className="detalle-recursos">

      <div className="detalle-card detalle-recursos-card">
        <h2>Archivos adjuntos</h2>

        {eventoSeleccionado.archivos?.length > 0 ? (
          <div className="detalle-recursos-lista">
            {eventoSeleccionado.archivos.map((archivo, index) => (
              <div
                className="detalle-recurso"
                key={archivo.id || `${archivo.nombre}-${index}`}
              >
                <div className="detalle-recurso-icono" aria-hidden="true">
                  📎
                </div>

                <div className="detalle-recurso-contenido">
                  <strong>{archivo.nombre || "No disponible"}</strong>
                  <span>
                    Tipo: {archivo.tipo || "No disponible"}
                  </span>
                  <span>
                    Extensión: {archivo.extension || "No disponible"}
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="detalle-recursos-vacio">
            No hay archivos adjuntos.
          </p>
        )}
      </div>

      <div className="detalle-card detalle-recursos-card">
        <h2>Enlaces</h2>

        {eventoSeleccionado.enlaces?.length > 0 ? (
          <div className="detalle-recursos-lista">
            {eventoSeleccionado.enlaces.map((enlace, index) => (
              <div
                className="detalle-recurso"
                key={enlace.id || `${enlace.url}-${index}`}
              >
                <div className="detalle-recurso-icono" aria-hidden="true">
                  🔗
                </div>

                <div className="detalle-recurso-contenido">
                  {enlace.url ? (
                    <span
                      className="detalle-recurso-enlace"
                    >
                      {enlace.url}
                    </span>
                  ) : (
                    <strong>No disponible</strong>
                  )}
                  <span>
                    Dominio: {enlace.dominio || "No disponible"}
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="detalle-recursos-vacio">
            No hay enlaces.
          </p>
        )}
      </div>

    </div>
  )
}

export default AdjuntosEnlacesPanel
