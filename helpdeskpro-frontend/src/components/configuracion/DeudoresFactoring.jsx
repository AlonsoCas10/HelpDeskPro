import SelectorExcel from '../SelectorExcel'
// Contexto factoring → Deudores: carga del Excel de deudores y vista previa.
function DeudoresFactoring({ archivoDeudores, deudoresExcel, errorDeudoresExcel, mostrarDeudores, seleccionarExcelDeudores, setMostrarDeudores, vistaFactoring }) {
  return (
    <>
      {/* ==================================
          DEUDORES
      =================================== */}

      {vistaFactoring === "deudores" && (

        <div className="asistente-campo">

          <label>
            Deudores (RUC Cliente requerido)
          </label>


          <SelectorExcel
  id="excel-deudores"
  archivo={archivoDeudores}
  onArchivoSeleccionado={seleccionarExcelDeudores}
  descripcion="Carga el Excel de deudores. Debe incluir RUC Cliente."
/>

          {errorDeudoresExcel && (
            <p role="alert" className="integraciones-error">
              {errorDeudoresExcel}
            </p>
          )}


          {deudoresExcel.length > 0 && (

            <button
              type="button"
              className="boton-secundario"
              onClick={() =>
                setMostrarDeudores(
                  !mostrarDeudores
                )
              }
            >

              {mostrarDeudores
                ? "Ocultar datos"
                : "Visualizar datos"}

            </button>

          )}


          {mostrarDeudores &&
            deudoresExcel.length > 0 && (

              <div className="clientes-tabla-container">

                <table className="clientes-tabla">

                  <thead>

                    <tr>

                      {Object.keys(
                        deudoresExcel[0]
                      ).map(
                        (columna) => (

                          <th
                            key={columna}
                          >
                            {columna}
                          </th>

                        )
                      )}

                    </tr>

                  </thead>


                  <tbody>

                    {deudoresExcel.map(
                      (deudor, indice) => (

                        <tr
                          key={indice}
                        >

                          {Object.values(
                            deudor
                          ).map(
                            (
                              valor,
                              index
                            ) => (

                              <td
                                key={index}
                              >
                                {String(
                                  valor ??
                                    ""
                                )}
                              </td>

                            )
                          )}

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

export default DeudoresFactoring
