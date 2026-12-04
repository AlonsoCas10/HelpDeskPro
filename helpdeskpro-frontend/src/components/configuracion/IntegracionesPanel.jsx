import './IntegracionesPanel.css'
// Sección Integraciones de Configuración: activa o desactiva la conexión con Gmail.
function IntegracionesPanel({ gmailActivo, gmailCargando, gmailError, cambiarEstadoGmail }) {
  return (
    <div className="integraciones-panel">

      <div className="integraciones-header">

        <div>

          <h2>
            Conexiones disponibles
          </h2>

          <p>
            Activa la fuente de correo que utilizará
            FactSafe para recibir eventos.
          </p>

        </div>

      </div>


      <div className="integraciones-grid">

        {/* ==================================
            GMAIL
        =================================== */}

        <article
          className={
            `integracion-card ${
              gmailActivo
                ? 'integracion-card-activa'
                : ''
            }`
          }
        >

          <div className="integracion-card-topline">

            <span
              className="integracion-icono"
              aria-hidden="true"
            >
              ✉
            </span>

            <label className="integracion-switch">

              <input
                type="checkbox"
                checked={gmailActivo}
                onChange={cambiarEstadoGmail}
                disabled={gmailCargando}
                aria-label="Activar Gmail"
              />

              <span className="integracion-slider" />

            </label>

          </div>


          <h3>
            Gmail
          </h3>


          <p>
            Analiza correos entrantes de Google Workspace
            contra tu configuración.
          </p>


          <span
            className={
              `integracion-estado ${
                gmailActivo
                  ? 'integracion-estado-activa'
                  : ''
              }`
            }
          >
            {
              gmailCargando
                ? 'Actualizando...'
                : gmailActivo
                  ? 'Activo'
                  : 'Inactivo'
            }
          </span>

        </article>


        {/* ==================================
            OUTLOOK
        =================================== */}

        <article
          className="integracion-card integracion-card-deshabilitada"
        >

          <div className="integracion-card-topline">

            <span
              className="integracion-icono"
              aria-hidden="true"
            >
              ✉
            </span>

            <span
              className="integracion-switch integracion-switch-disabled"
              aria-hidden="true"
            >
              <span className="integracion-slider" />
            </span>

          </div>


          <h3>
            Microsoft Outlook
          </h3>


          <p>
            Esta integración no está disponible
            en el MVP.
          </p>


          <span className="integracion-estado">
            No disponible
          </span>

        </article>


        {/* ==================================
            WHATSAPP
        =================================== */}

        <article
          className="integracion-card integracion-card-deshabilitada"
        >

          <div className="integracion-card-topline">

            <span
              className="integracion-icono"
              aria-hidden="true"
            >
              ♙
            </span>

            <span
              className="integracion-switch integracion-switch-disabled"
              aria-hidden="true"
            >
              <span className="integracion-slider" />
            </span>

          </div>


          <h3>
            WhatsApp Business
          </h3>


          <p>
            Las alertas por WhatsApp están
            fuera del alcance del MVP.
          </p>


          <span className="integracion-estado">
            No disponible
          </span>

        </article>


        {/* ==================================
            TEAMS
        =================================== */}

        <article
          className="integracion-card integracion-card-deshabilitada"
        >

          <div className="integracion-card-topline">

            <span
              className="integracion-icono"
              aria-hidden="true"
            >
              ♙
            </span>

            <span
              className="integracion-switch integracion-switch-disabled"
              aria-hidden="true"
            >
              <span className="integracion-slider" />
            </span>

          </div>


          <h3>
            Microsoft Teams
          </h3>


          <p>
            Las alertas por Teams están
            fuera del alcance del MVP.
          </p>


          <span className="integracion-estado">
            No disponible
          </span>

        </article>

      </div>


      {/* ==================================
          ERROR GMAIL
      =================================== */}

      {gmailError && (

        <p
          className="integraciones-error"
          role="alert"
        >
          {gmailError}
        </p>

      )}

    </div>
  )
}

export default IntegracionesPanel
