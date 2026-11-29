// Formulario de registro manual de un evento. El estado vive en useFormularioEvento.
function FormularioEvento({ formulario }) {
  const { setMostrarFormulario, correoRemitente, setCorreoRemitente, destinatario, setDestinatario, setArchivos, asunto, setAsunto, clasificacion, setClasificacion, fechaHora, setFechaHora, guardarEvento } = formulario

  return (

    <div className="formulario-evento">

      <h2>
        Registrar nuevo evento
      </h2>


      <div className="formulario-grid">


        {/* REMITENTE */}

        <div className="campo-evento">

          <label>
            Remitente
          </label>

          <input
            type="email"
            placeholder="ejemplo@empresa.com"
            value={correoRemitente}
            onChange={(e) => setCorreoRemitente(e.target.value)}
          />

        </div>

        {/* DESTINATARIO */}

        <div className="campo-evento">

          <label>
            Destinatario
          </label>

          <input
            type="email"
            placeholder="destinatario@empresa.com"
            value={destinatario}
            onChange={(e) => setDestinatario(e.target.value)}
          />

        </div>


        {/* ADJUNTO */}

        <div className="campo-evento">

          <label>
            Adjunto
          </label>

          <input
            type="file"
            accept=".pdf,.doc,.docx,.xls,.xlsx,.odf,.odt,.ods,.exe"
            onChange={(e) => {

              if (e.target.files.length > 0) {

                const archivo = e.target.files[0]
                const extension = archivo.name.includes(".")
                  ? archivo.name.split(".").pop()
                  : ""
                setArchivos([{
                  nombre: archivo.name,
                  tipo: archivo.type,
                  extension
                }])

              }

            }}
          />

        </div>


        {/* ASUNTO */}

        <div className="campo-evento">

          <label>
            Asunto
          </label>

          <input
            type="text"
            placeholder="Asunto del correo"
            value={asunto}
            onChange={(e) => setAsunto(e.target.value)}
          />

        </div>


        {/* CLASIFICACIÓN */}

        <div className="campo-evento">

          <label>
            Clasificación
          </label>

          <select
            value={clasificacion}
            onChange={(e) => setClasificacion(e.target.value)}
          >

            <option value="">
              Seleccionar clasificación
            </option>

            <option value="Seguro">
              Seguro
            </option>

            <option value="Sospechoso">
              Sospechoso
            </option>

            <option value="Crítico">
              Crítico
            </option>

          </select>

        </div>

        {/* FECHA Y HORA */}

        <div className="campo-evento">

          <label>
            Fecha y hora
          </label>

          <input
            type="datetime-local"
            value={fechaHora}
            onChange={(e) => setFechaHora(e.target.value)}
          />

        </div>


      </div>


      {/* =================================================
          BOTONES DEL FORMULARIO
          ================================================= */}

      <div className="formulario-botones">


        {/* CANCELAR */}

        <button
          className="btn-cancelar"
          onClick={() => setMostrarFormulario(false)}
        >
          Cancelar
        </button>


        {/* GUARDAR */}

        <button
          className="btn-guardar-evento"
          onClick={guardarEvento}
        >
          Guardar evento
        </button>


      </div>

    </div>
  )
}

export default FormularioEvento
