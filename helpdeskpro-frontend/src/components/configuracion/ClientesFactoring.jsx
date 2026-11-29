import { columnasCliente } from './datosExcel'
import { valorCliente } from './datosExcel'

// Contexto factoring → Clientes: carga del Excel de clientes VIP y vista previa.
function ClientesFactoring({ archivoClientes, clientesExcel, mostrarClientes, seleccionarExcelClientes, setMostrarClientes, vistaFactoring }) {
  return (
    <>
      {/* ==================================
          CLIENTES
      =================================== */}

      {vistaFactoring === "clientes" && (

        <div className="asistente-campo">

          <label>
            Clientes
          </label>


          <input
            type="file"
            accept=".xlsx,.xls"
            id="excel-clientes"
            onChange={(e) =>
              seleccionarExcelClientes(
                e.target.files[0]
              )
            }
            hidden
          />


          <label
            htmlFor="excel-clientes"
            className="boton-secundario"
          >
            Seleccionar Excel
          </label>


          {archivoClientes && (

            <p>

              Archivo seleccionado:{" "}

              <strong>
                {archivoClientes.name}
              </strong>

            </p>

          )}


          {clientesExcel.length > 0 && (

            <button
              type="button"
              className="boton-secundario"
              onClick={() =>
                setMostrarClientes(
                  !mostrarClientes
                )
              }
            >

              {mostrarClientes
                ? "Ocultar datos"
                : "Visualizar datos"}

            </button>

          )}


          {mostrarClientes &&
            clientesExcel.length > 0 && (

              <div className="clientes-tabla-container">

                <table className="clientes-tabla">

                  <thead>

                    <tr>

                      {columnasCliente.map((columna) => (
                        <th key={columna.titulo}>
                          {columna.titulo}
                        </th>
                      ))}

                    </tr>

                  </thead>


                  <tbody>

                    {clientesExcel.map(
                      (cliente, indice) => (

                        <tr
                          key={indice}
                        >

                          {columnasCliente.map((columna) => (
                            <td key={columna.titulo}>
                              {String(
                                valorCliente(cliente, columna.claves)
                              )}
                            </td>
                          ))}

                        </tr>

                      )
                    )}

                  </tbody>

                </table>

              </div>

            )}

        </div>

      )}
    </>
  )
}

export default ClientesFactoring
