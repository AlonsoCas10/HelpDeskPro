// Sección Contexto operativo del Asistente.
function ContextoOperativoSeccion({ documentosRecibidosDiariamente, promedioOperacionesDiarias, setDocumentosRecibidosDiariamente, setPromedioOperacionesDiarias }) {
  return (
    <>
      {/* ==================================
          CONTEXTO OPERATIVO
      =================================== */}

      <h3>
        Contexto operativo
      </h3>


      <div className="asistente-campo">

        <label>
          ¿Qué tipo de documentos
          recibe diariamente? *
        </label>


        <select
          value={
            documentosRecibidosDiariamente
          }
          onChange={(e) =>
            setDocumentosRecibidosDiariamente(
              e.target.value
            )
          }
        >

          <option value="">
            Seleccione un tipo de documento
          </option>

          <option value="Facturas">
            Facturas
          </option>

          <option value="Órdenes de compra">
            Órdenes de compra
          </option>

          <option value="Contratos">
            Contratos
          </option>

          <option value="Estados de cuenta">
            Estados de cuenta
          </option>

          <option value="Comprobantes de pago">
            Comprobantes de pago
          </option>

          <option value="Documentos de clientes">
            Documentos de clientes
          </option>

          <option value="Documentos de deudores">
            Documentos de deudores
          </option>

          <option value="Otros documentos financieros">
            Otros documentos financieros
          </option>

        </select>

      </div>


      <div className="asistente-campo">

        <label>
          Promedio de operaciones diarias *
        </label>

        <input
          type="number"
          value={
            promedioOperacionesDiarias
          }
          onChange={(e) =>
            setPromedioOperacionesDiarias(
              e.target.value
            )
          }
          placeholder="Ej. 100"
        />

      </div>
    </>
  )
}

export default ContextoOperativoSeccion
