// Sección Perfil de riesgo y situaciones riesgosas del Asistente.
function PerfilRiesgoSeccion({ perdidaNoVipMax, perdidaNoVipMin, perdidaVipMax, perdidaVipMin, setPerdidaNoVipMax, setPerdidaNoVipMin, setPerdidaVipMax, setPerdidaVipMin, setSituacionesRiesgosas, situacionesRiesgosas }) {
  return (
    <>
      {/* ==================================
          PERFIL DE RIESGO
      =================================== */}

      <h3>
        Perfil de riesgo
      </h3>


      <div className="asistente-campo">

        <label>
          Pérdida potencial mínima —
          cliente o área VIP *
        </label>

        <input
          type="number"
          value={perdidaVipMin}
          onChange={(e) =>
            setPerdidaVipMin(
              e.target.value
            )
          }
          placeholder="Ej. 10000"
        />

      </div>


      <div className="asistente-campo">

        <label>
          Pérdida potencial máxima —
          cliente o área VIP *
        </label>

        <input
          type="number"
          value={perdidaVipMax}
          onChange={(e) =>
            setPerdidaVipMax(
              e.target.value
            )
          }
          placeholder="Ej. 100000"
        />

      </div>


      <div className="asistente-campo">

        <label>
          Pérdida potencial mínima —
          cliente o área no VIP *
        </label>

        <input
          type="number"
          value={perdidaNoVipMin}
          onChange={(e) =>
            setPerdidaNoVipMin(
              e.target.value
            )
          }
          placeholder="Ej. 1000"
        />

      </div>


      <div className="asistente-campo">

        <label>
          Pérdida potencial máxima —
          cliente o área no VIP *
        </label>

        <input
          type="number"
          value={perdidaNoVipMax}
          onChange={(e) =>
            setPerdidaNoVipMax(
              e.target.value
            )
          }
          placeholder="Ej. 10000"
        />

      </div>


      {/* ==================================
          SITUACIONES RIESGOSAS
      =================================== */}

      <div className="asistente-campo">

        <label>
          ¿Qué situaciones o solicitudes
          de correo considera especialmente
          riesgosas? *
        </label>


        <select
          value={situacionesRiesgosas}
          onChange={(e) =>
            setSituacionesRiesgosas(
              e.target.value
            )
          }
        >

          <option value="">
            Seleccione una situación
          </option>

          <option value="Cambio de cuenta bancaria">
            Cambio de cuenta bancaria
          </option>

          <option value="Cambio de beneficiario">
            Cambio de beneficiario
          </option>

          <option value="Modificación de datos de pago">
            Modificación de datos de pago
          </option>

          <option value="Solicitud urgente de transferencia">
            Solicitud urgente de transferencia
          </option>

          <option value="Solicitud de información confidencial">
            Solicitud de información confidencial
          </option>

          <option value="Envío de documentos sensibles">
            Envío de documentos sensibles
          </option>

          <option value="Solicitud de desembolso">
            Solicitud de desembolso
          </option>

        </select>

      </div>
    </>
  )
}

export default PerfilRiesgoSeccion
