// Sección Información de la organización del Asistente.
function OrganizacionSeccion({ areasCriticas, cantidadColaboradores, monedaId, monedas, nombreEmpresa, setAreasCriticas, setCantidadColaboradores, setMonedaId, setNombreEmpresa, setUmbralMontoRelevante, umbralMontoRelevante }) {
  return (
    <>
      {/* ==================================
          INFORMACIÓN DE LA ORGANIZACIÓN
      =================================== */}

      <h3>
        Información de la organización
      </h3>


      <div className="asistente-campo">

        <label>
          Nombre de la empresa *
        </label>

        <input
          type="text"
          value={nombreEmpresa}
          onChange={(e) =>
            setNombreEmpresa(
              e.target.value
            )
          }
          placeholder="Ingrese el nombre de la empresa"
        />

      </div>


      <div className="asistente-campo">

        <label>
          Moneda principal *
        </label>

        <select
          value={monedaId}
          onChange={(e) =>
            setMonedaId(
              e.target.value
            )
          }
        >

          <option value="">
            Seleccione una moneda
          </option>

          {monedas.map((item) => (
            <option key={item.id} value={String(item.id)}>
              {item.nombre}
            </option>
          ))}

        </select>

      </div>


      <div className="asistente-campo">

        <label>
          Umbral de monto relevante *
        </label>

        <input
          type="number"
          value={umbralMontoRelevante}
          onChange={(e) =>
            setUmbralMontoRelevante(
              e.target.value
            )
          }
          placeholder="Ej. 50000"
        />

      </div>


      <div className="asistente-campo">

        <label>
          Cantidad de colaboradores *
        </label>

        <input
          type="number"
          value={cantidadColaboradores}
          onChange={(e) =>
            setCantidadColaboradores(
              e.target.value
            )
          }
          placeholder="Ej. 50"
        />

      </div>


      <div className="asistente-campo">

        <label>
          ¿Cuál es el área crítica
          de la organización? *
        </label>

        <select
          value={areasCriticas}
          onChange={(e) =>
            setAreasCriticas(
              e.target.value
            )
          }
        >

          <option value="">
            Seleccione un área
          </option>

          <option value="Finanzas">
            Finanzas
          </option>

          <option value="Contabilidad">
            Contabilidad
          </option>

          <option value="Tesorería">
            Tesorería
          </option>

          <option value="Operaciones">
            Operaciones
          </option>

          <option value="TI">
            Tecnología de la Información
          </option>

          <option value="Riesgos">
            Riesgos
          </option>

          <option value="Créditos">
            Créditos
          </option>

          <option value="Cobranzas">
            Cobranzas
          </option>

          <option value="Administración">
            Administración
          </option>

          <option value="Legal">
            Legal
          </option>

        </select>

      </div>
    </>
  )
}

export default OrganizacionSeccion
