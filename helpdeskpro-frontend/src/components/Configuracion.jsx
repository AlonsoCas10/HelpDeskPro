import { useState } from 'react'
import '../App.css'
import IntegracionesPanel from './configuracion/IntegracionesPanel'
import useIntegracionGmail from './configuracion/useIntegracionGmail'
import useAsistenteConfiguracion from './configuracion/useAsistenteConfiguracion'
import OrganizacionSeccion from './configuracion/OrganizacionSeccion'
import UsuariosCriticosSeccion from './configuracion/UsuariosCriticosSeccion'
import ContextoOperativoSeccion from './configuracion/ContextoOperativoSeccion'
import ClientesFactoring from './configuracion/ClientesFactoring'
import DeudoresFactoring from './configuracion/DeudoresFactoring'
import PerfilRiesgoSeccion from './configuracion/PerfilRiesgoSeccion'
import DatosCargados from './DatosCargados'
import './Configuracion.css'

function Configuracion({ esAdministrador = false }) {

  const [seccion, setSeccion] = useState("asistente")
  const [vistaFactoring, setVistaFactoring] = useState("")

  const {
    nombreEmpresa,
    setNombreEmpresa,
    configuracionExistente,
    monedas,
    monedaId,
    setMonedaId,
    umbralMontoRelevante,
    setUmbralMontoRelevante,
    cantidadColaboradores,
    setCantidadColaboradores,
    areasCriticas,
    setAreasCriticas,
    archivoUsuarios,
    usuariosExcel,
    mostrarUsuariosExcel,
    setMostrarUsuariosExcel,
    documentosRecibidosDiariamente,
    setDocumentosRecibidosDiariamente,
    promedioOperacionesDiarias,
    setPromedioOperacionesDiarias,
    archivoClientes,
    clientesExcel,
    mostrarClientes,
    setMostrarClientes,
    archivoDeudores,
    deudoresExcel,
    mostrarDeudores,
    setMostrarDeudores,
    errorDeudoresExcel,
    perdidaVipMin,
    setPerdidaVipMin,
    perdidaVipMax,
    setPerdidaVipMax,
    perdidaNoVipMin,
    setPerdidaNoVipMin,
    perdidaNoVipMax,
    setPerdidaNoVipMax,
    situacionesRiesgosas,
    setSituacionesRiesgosas,
    seleccionarExcelUsuarios,
    seleccionarExcelClientes,
    seleccionarExcelDeudores,
    guardarConfiguracion,
  } = useAsistenteConfiguracion()

  const { gmailActivo, gmailCargando, gmailError, cambiarEstadoGmail } =
    useIntegracionGmail(esAdministrador)


  // ==========================================
  // INTERFAZ
  // ==========================================

  return (

    <div className="configuracion-container">

      {/* ======================================
          ENCABEZADO
      ======================================= */}

      <div className="configuracion-header">

        <h1>
          Configuración
        </h1>

        <p>
          Configure la información de su
          organización y los parámetros
          utilizados para la evaluación
          de riesgos.
        </p>

      </div>


      {/* ======================================
          PESTAÑAS PRINCIPALES
      ======================================= */}

      <div className="configuracion-tabs">

        {esAdministrador && (
          <>
            <button
              className={
                seccion === "integraciones"
                  ? "tab-activa"
                  : ""
              }
              onClick={() =>
                setSeccion("integraciones")
              }
            >
              Integraciones
            </button>

            <button
              className={
                seccion === "usuarios"
                  ? "tab-activa"
                  : ""
              }
              onClick={() =>
                setSeccion("usuarios")
              }
            >
              Usuarios y Roles
            </button>

            <button
              className={
                seccion === "datos"
                  ? "tab-activa"
                  : ""
              }
              onClick={() =>
                setSeccion("datos")
              }
            >
              Datos cargados
            </button>
          </>
        )}

        <button
          className={
            seccion === "asistente"
              ? "tab-activa"
              : ""
          }
          onClick={() =>
            setSeccion("asistente")
          }
        >
          Asistente de datos
        </button>

      </div>


      {/* ======================================
          TARJETA PRINCIPAL
      ======================================= */}

      <div className="configuracion-card">


        {/* ====================================
            INTEGRACIONES
        ===================================== */}

        {esAdministrador &&
          seccion === "integraciones" && (

            <IntegracionesPanel
              gmailActivo={gmailActivo}
              gmailCargando={gmailCargando}
              gmailError={gmailError}
              cambiarEstadoGmail={cambiarEstadoGmail}
            />

          )}


        {/* ====================================
            USUARIOS Y ROLES
        ===================================== */}

        {esAdministrador &&
          seccion === "usuarios" && (

            <div className="asistente-datos">

              <div className="asistente-header">

                <h2>
                  Usuarios y Roles
                </h2>

                <p>
                  La administración de usuarios
                  se encuentra disponible desde
                  el módulo correspondiente.
                </p>

              </div>

            </div>

          )}


        {/* ====================================
            DATOS CARGADOS
        ===================================== */}

        {esAdministrador &&
          seccion === "datos" && (

            <DatosCargados />

          )}


        {/* ====================================
            ASISTENTE DE DATOS
        ===================================== */}

        {seccion === "asistente" && (

          <div className="asistente-datos">

            <div className="asistente-header">

              <h2>
                Asistente de datos
              </h2>

              <p>
                Configure los datos necesarios
                para evaluar los riesgos de
                ciberseguridad de la organización.
              </p>

            </div>


            <OrganizacionSeccion
              areasCriticas={areasCriticas}
              cantidadColaboradores={cantidadColaboradores}
              monedaId={monedaId}
              monedas={monedas}
              nombreEmpresa={nombreEmpresa}
              setAreasCriticas={setAreasCriticas}
              setCantidadColaboradores={setCantidadColaboradores}
              setMonedaId={setMonedaId}
              setNombreEmpresa={setNombreEmpresa}
              setUmbralMontoRelevante={setUmbralMontoRelevante}
              umbralMontoRelevante={umbralMontoRelevante}
            />

            <UsuariosCriticosSeccion
              archivoUsuarios={archivoUsuarios}
              mostrarUsuariosExcel={mostrarUsuariosExcel}
              seleccionarExcelUsuarios={seleccionarExcelUsuarios}
              setMostrarUsuariosExcel={setMostrarUsuariosExcel}
              usuariosExcel={usuariosExcel}
            />

            <ContextoOperativoSeccion
              documentosRecibidosDiariamente={documentosRecibidosDiariamente}
              promedioOperacionesDiarias={promedioOperacionesDiarias}
              setDocumentosRecibidosDiariamente={setDocumentosRecibidosDiariamente}
              setPromedioOperacionesDiarias={setPromedioOperacionesDiarias}
            />

            {/* ==================================
                CONTEXTO FACTORING
            =================================== */}

            <h3>
              Contexto factoring
            </h3>


            <div className="configuracion-tabs">

              <button
                className={
                  vistaFactoring === "clientes"
                    ? "tab-activa"
                    : ""
                }
                onClick={() =>
                  setVistaFactoring(
                    "clientes"
                  )
                }
              >
                Clientes
              </button>


              <button
                className={
                  vistaFactoring === "deudores"
                    ? "tab-activa"
                    : ""
                }
                onClick={() =>
                  setVistaFactoring(
                    "deudores"
                  )
                }
              >
                Deudores
              </button>

            </div>


            <ClientesFactoring
              archivoClientes={archivoClientes}
              clientesExcel={clientesExcel}
              mostrarClientes={mostrarClientes}
              seleccionarExcelClientes={seleccionarExcelClientes}
              setMostrarClientes={setMostrarClientes}
              vistaFactoring={vistaFactoring}
            />

            <DeudoresFactoring
              archivoDeudores={archivoDeudores}
              deudoresExcel={deudoresExcel}
              errorDeudoresExcel={errorDeudoresExcel}
              mostrarDeudores={mostrarDeudores}
              seleccionarExcelDeudores={seleccionarExcelDeudores}
              setMostrarDeudores={setMostrarDeudores}
              vistaFactoring={vistaFactoring}
            />

            <PerfilRiesgoSeccion
              perdidaNoVipMax={perdidaNoVipMax}
              perdidaNoVipMin={perdidaNoVipMin}
              perdidaVipMax={perdidaVipMax}
              perdidaVipMin={perdidaVipMin}
              setPerdidaNoVipMax={setPerdidaNoVipMax}
              setPerdidaNoVipMin={setPerdidaNoVipMin}
              setPerdidaVipMax={setPerdidaVipMax}
              setPerdidaVipMin={setPerdidaVipMin}
              setSituacionesRiesgosas={setSituacionesRiesgosas}
              situacionesRiesgosas={situacionesRiesgosas}
            />

            {/* ==================================
                GUARDAR
            =================================== */}

            <div className="asistente-campo">

              <button
                type="button"
                onClick={
                  guardarConfiguracion
                }
              >
                {configuracionExistente
                  ? 'Actualizar configuración'
                  : 'Guardar configuración'}
              </button>

            </div>

          </div>

        )}

      </div>

    </div>

  )

}

export default Configuracion