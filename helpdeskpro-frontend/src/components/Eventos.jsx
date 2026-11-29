import { useState, useEffect, useRef } from 'react'
import '../App.css'
import { listarEventos } from '../api/eventosApi'
import { obtenerImpactoEvento } from '../api/impactoApi'
import { obtenerCorrelacionEvento } from '../api/correlacionApi'
import PasosASeguir from './PasosASeguir'
import ContextoFactoringPanel from './eventos/ContextoFactoringPanel'
import ImpactoFinancieroPanel from './eventos/ImpactoFinancieroPanel'
import TablaEventos from './eventos/TablaEventos'
import AdjuntosEnlacesPanel from './eventos/AdjuntosEnlacesPanel'
import FormularioEvento from './eventos/FormularioEvento'
import useFormularioEvento from './eventos/useFormularioEvento'
import ResumenPanel from './eventos/ResumenPanel'
import useRegistroAnalisis from './eventos/useRegistroAnalisis'
import './Eventos.css'

// Cambiar a true para mostrar las secciones que aún no tienen contenido.
const MOSTRAR_EN_DESARROLLO = false

function Eventos() {

  const [eventos, setEventos] = useState([])
  const [eventosCargando, setEventosCargando] = useState(true)
  const [busqueda, setBusqueda] = useState("")

  const formulario = useFormularioEvento(setEventos)
  const { mostrarFormulario, setMostrarFormulario } = formulario


  // Controla si mostramos la lista o el detalle
  const [vista, setVista] = useState("lista")

  // Guarda el evento seleccionado
  const [eventoSeleccionado, setEventoSeleccionado] = useState(null)

  const [seccionDetalle, setSeccionDetalle] = useState("Resumen")
  const registro = useRegistroAnalisis()

  const [impactoFinanciero, setImpactoFinanciero] = useState(null)
  const [impactoFinancieroCargando, setImpactoFinancieroCargando] = useState(false)
  const [impactoFinancieroError, setImpactoFinancieroError] = useState("")

  const [correlacion, setCorrelacion] = useState(null)
  const [correlacionCargando, setCorrelacionCargando] = useState(false)
  const [correlacionError, setCorrelacionError] = useState("")

  

  
  // =====================================================
  // OBTENER EVENTOS Y ACTUALIZAR AUTOMÁTICAMENTE
  // =====================================================

  useEffect(() => {
    let componenteActivo = true

    async function cargarEventos() {
      try {
        const respuesta = await listarEventos()

        
      console.log("RESPUESTA DEL BACKEND:", respuesta.data)
      console.log("¿ES UNA LISTA?:", Array.isArray(respuesta.data))

      if (componenteActivo) {
        if (Array.isArray(respuesta.data)) {
          // Más recientes primero
          setEventos([...respuesta.data].sort((a, b) => (b.id ?? 0) - (a.id ?? 0)))
        } else {
          console.warn(
            "La respuesta de /eventos no es una lista:",
            respuesta.data
          )
          setEventos([])
        }
      }


      } catch (error) {
        console.error("Error al obtener eventos:", error)
      } finally {
        if (componenteActivo) {
          setEventosCargando(false)
        }
      }
    }

    // Primera consulta al ingresar al módulo
    cargarEventos()

    // Sin recarga automática: con RDS cada consulta tarda segundos y repetirla
    // cada 5 s saturaba el backend. Para ver correos nuevos, recargar la página.
    return () => {
      componenteActivo = false
    }

  }, [])

  // Impacto financiero y correlación del evento abierto.
  // Se piden juntos y en paralelo apenas se abre el detalle (mientras se lee el Resumen),
  // y se guardan por evento: cambiar de pestaña o volver a abrir el evento no repite la consulta.
  const cacheDetalle = useRef(new Map())

  useEffect(() => {
    const id = eventoSeleccionado?.id
    if (!id) {
      return
    }

    let componenteActivo = true

    const mostrarImpacto = (r) => {
      setImpactoFinanciero(r.ok ? r.data : null)
      setImpactoFinancieroError(r.ok ? '' : r.error)
      setImpactoFinancieroCargando(false)
    }
    const mostrarCorrelacion = (r) => {
      setCorrelacion(r.ok ? r.data : null)
      setCorrelacionError(r.ok ? '' : r.error)
      setCorrelacionCargando(false)
    }

    const guardado = cacheDetalle.current.get(id)
    if (guardado) {
      mostrarImpacto(guardado.impacto)
      mostrarCorrelacion(guardado.correlacion)
      return
    }

    setImpactoFinanciero(null)
    setImpactoFinancieroError('')
    setImpactoFinancieroCargando(true)
    setCorrelacion(null)
    setCorrelacionError('')
    setCorrelacionCargando(true)

    const pedirImpacto = obtenerImpactoEvento(id)
      .then((respuesta) => ({ ok: true, data: respuesta.data }))
      .catch((error) => ({
        ok: false,
        error: error.response?.status === 404
          ? 'Impacto financiero no estimable por falta de contexto.'
          : error.response?.data?.message || 'No se pudo consultar el impacto financiero.',
        temporal: error.response?.status !== 404,
      }))
      .then((r) => {
        if (componenteActivo) mostrarImpacto(r)
        return r
      })

    const pedirCorrelacion = obtenerCorrelacionEvento(id)
      .then((respuesta) => ({ ok: true, data: respuesta.data }))
      .catch((error) => (
        error.response?.status === 404
          ? { ok: true, data: null }
          : {
              ok: false,
              error: error.response?.data?.message || 'No se pudo consultar la correlación.',
              temporal: true,
            }
      ))
      .then((r) => {
        if (componenteActivo) mostrarCorrelacion(r)
        return r
      })

    Promise.all([pedirImpacto, pedirCorrelacion]).then(([impacto, correlacion]) => {
      // Los errores de red no se guardan, para reintentar al volver a abrir el evento.
      if (!impacto.temporal && !correlacion.temporal) {
        cacheDetalle.current.set(id, { impacto, correlacion })
      }
    })

    return () => {
      componenteActivo = false
    }
  }, [eventoSeleccionado?.id])


  // =====================================================
  // FILTRAR EVENTOS
  // =====================================================

  const eventosFiltrados = eventos.filter((evento) => {

    const texto = busqueda.toLowerCase()

    return (

      evento.codigo?.toLowerCase().includes(texto) ||

      evento.correoRemitente?.toLowerCase().includes(texto) ||

      evento.destinatario?.toLowerCase().includes(texto) ||

      evento.asunto?.toLowerCase().includes(texto) ||

      evento.archivos?.some((archivo) =>
        archivo.nombre?.toLowerCase().includes(texto)
      )

    )

  })



  // =====================================================
  // RETURN
  // =====================================================

  return (

    <div className="eventos-container">


      {/* =====================================================
          VISTA DE LISTA
          ===================================================== */}

      {vista === "lista" && (

        <>


          {/* ENCABEZADO */}

          <div className="eventos-header">

            <div>

              <h1>
                Eventos
              </h1>

              <p>
                Registro de eventos de correo electrónico
              </p>

            </div>


            <button
              className="btn-nuevo-evento"
              onClick={() => setMostrarFormulario(true)}
            >
              + Nuevo evento
            </button>

          </div>


          {/* =================================================
              FILTRO
              ================================================= */}

          <div className="filtro-eventos">

            <input
              type="text"
              placeholder="Buscar evento..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />

          </div>


          {/* =================================================
              FORMULARIO
              ================================================= */}

          {mostrarFormulario && (
            <FormularioEvento formulario={formulario} />

          )}


          {/* =================================================
              TABLA
              ================================================= */}

          <TablaEventos
            eventosCargando={eventosCargando}
            eventosFiltrados={eventosFiltrados}
            setEventoSeleccionado={setEventoSeleccionado}
            setVista={setVista}
          />


        </>

      )}

      {/* =====================================================
          VISTA DE DETALLE
          ===================================================== */}

      {vista === "detalle" && eventoSeleccionado && (
        <div className="detalle-container">

          {/* BOTÓN VOLVER */}
          <button
            className="btn-volver"
            onClick={() => {
              setVista("lista")
              setEventoSeleccionado(null)
            }}
          >
            ← Volver a eventos
          </button>


          
          {/* INFORMACIÓN DEL EVENTO */}
          <div className="detalle-header">

            <div className="detalle-header-info">
              <h1>{eventoSeleccionado.codigo}</h1>

              <p>
                {eventoSeleccionado.asunto || "Evento de correo electrónico"}
              </p>
            </div>

          </div>



          {/* 5 OPCIONES */}
          <div className="detalle-tabs">

            <button
              className={
                seccionDetalle === "Resumen"
                  ? "tab-activa"
                  : ""
              }
              onClick={() => setSeccionDetalle("Resumen")}
            >
              Resumen
            </button>

            <button
              className={
                seccionDetalle === "Archivos adjuntos y enlaces"
                  ? "tab-activa"
                  : ""
              }
              onClick={() => setSeccionDetalle("Archivos adjuntos y enlaces")}
            >
              Archivos adjuntos y enlaces
            </button>

            {/* Oculta hasta que tenga contenido */}
            {MOSTRAR_EN_DESARROLLO && (
              <button
                className={
                  seccionDetalle === "Análisis técnico"
                    ? "tab-activa"
                    : ""
                }
                onClick={() => setSeccionDetalle("Análisis técnico")}
              >
                Análisis técnico
              </button>
            )}

            <button
              className={
                seccionDetalle === "Contexto factoring"
                  ? "tab-activa"
                  : ""
              }
              onClick={() => setSeccionDetalle("Contexto factoring")}
            >
              Contexto factoring
            </button>

            <button
              className={
                seccionDetalle === "Impacto financiero"
                  ? "tab-activa"
                  : ""
              }
              onClick={() => setSeccionDetalle("Impacto financiero")}
            >
              Impacto financiero
            </button>

            <button
              className={
                seccionDetalle === "Pasos a seguir"
                  ? "tab-activa"
                  : ""
              }
              onClick={() => setSeccionDetalle("Pasos a seguir")}
            >
              Pasos a seguir
            </button>

          </div>


          {/* DOS TARJETAS */}
          
          {seccionDetalle === "Resumen" && (
            <ResumenPanel eventoSeleccionado={eventoSeleccionado} registro={registro} />
          )}

          {seccionDetalle === "Contexto factoring" && (
            <ContextoFactoringPanel
              correlacion={correlacion}
              correlacionCargando={correlacionCargando}
              correlacionError={correlacionError}
            />
          )}

          {seccionDetalle === "Impacto financiero" && (
            <ImpactoFinancieroPanel
              impactoFinanciero={impactoFinanciero}
              impactoFinancieroCargando={impactoFinancieroCargando}
              impactoFinancieroError={impactoFinancieroError}
            />
          )}

          {seccionDetalle === "Pasos a seguir" && (
            <PasosASeguir
              evento={eventoSeleccionado}
              correlacion={correlacionError ? null : correlacion}
              correlacionCargando={correlacionCargando}
            />
          )}
          {seccionDetalle === "Archivos adjuntos y enlaces" && (
            <AdjuntosEnlacesPanel eventoSeleccionado={eventoSeleccionado} />
          )}

</div>
)}


    </div>

  )

}

export default Eventos
