import SelectorExcel from '../SelectorExcel'
// Sección Usuarios de áreas críticas del Asistente: carga del Excel, vista previa y tabla.
function UsuariosCriticosSeccion({ archivoUsuarios, mostrarUsuariosExcel, seleccionarExcelUsuarios, setMostrarUsuariosExcel, usuariosExcel }) {
  return (
    <>
      {/* ==================================
          USUARIOS DE ÁREAS CRÍTICAS
      =================================== */}

      <h3>
        Usuarios de áreas críticas
      </h3>


      <div className="asistente-campo">

        <label>
          Cargar usuarios desde Excel (opcional)
        </label>


        <SelectorExcel
  id="excel-usuarios"
  archivo={archivoUsuarios}
  onArchivoSeleccionado={seleccionarExcelUsuarios}
  descripcion="Carga el Excel con nombre, correo y area."
/>

      </div>


      {/* ==================================
          BOTÓN VISUALIZAR USUARIOS
      =================================== */}

      {usuariosExcel.length > 0 && (

        <div className="asistente-campo">

          <button
            type="button"
            className="boton-secundario"
            onClick={() =>
              setMostrarUsuariosExcel(
                !mostrarUsuariosExcel
              )
            }
          >

            {mostrarUsuariosExcel
              ? "Ocultar datos"
              : "Visualizar datos"}

          </button>

        </div>

      )}


      {/* ==================================
          TABLA USUARIOS
      =================================== */}

      {mostrarUsuariosExcel &&
        usuariosExcel.length > 0 && (

          <div className="clientes-tabla-container">

            <table className="clientes-tabla">

              <thead>

                <tr>

                  <th>
                    Nombre
                  </th>

                  <th>
                    Correo
                  </th>

                  <th>
                    Área
                  </th>

                </tr>

              </thead>


              <tbody>

                {usuariosExcel.map(
                  (usuario, indice) => {

                    const nombre =
                      usuario.nombre ??
                      usuario.Nombre ??
                      "-"

                    const correo =
                      usuario.correo ??
                      usuario.Correo ??
                      "-"

                    const area =
                      usuario.area ??
                      usuario.Area ??
                      "-"


                    return (

                      <tr key={indice}>

                        <td>
                          {nombre}
                        </td>

                        <td>
                          {correo}
                        </td>

                        <td>
                          {area}
                        </td>

                      </tr>

                    )

                  }
                )}

              </tbody>

            </table>

          </div>

        )}
    </>
  )
}

export default UsuariosCriticosSeccion
