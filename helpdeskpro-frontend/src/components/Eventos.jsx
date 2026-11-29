import { useState, useEffect, useRef } from 'react'
import '../App.css'
import { listarEventos, crearEvento } from '../api/eventosApi'
import { obtenerImpactoEvento } from '../api/impactoApi'
import { obtenerCorrelacionEvento } from '../api/correlacionApi'
import GhostLoading from './GhostLoading'
import PasosASeguir from './PasosASeguir'
import ContextoFactoringPanel from './eventos/ContextoFactoringPanel'
import ImpactoFinancieroPanel from './eventos/ImpactoFinancieroPanel'
import './Eventos.css'

// Cambiar a true para mostrar las secciones que aún no tienen contenido.
const MOSTRAR_EN_DESARROLLO = false

function Eventos() {

  const [mostrarFormulario, setMostrarFormulario] = useState(false)
  const [eventos, setEventos] = useState([])
  const [eventosCargando, setEventosCargando] = useState(true)
  const [busqueda, setBusqueda] = useState("")

  const [correoRemitente, setCorreoRemitente] = useState("")
  const [destinatario, setDestinatario] = useState("")
  const [archivos, setArchivos] = useState([])
  const [asunto, setAsunto] = useState("")
  const [clasificacion, setClasificacion] = useState("")
  const [fechaHora, setFechaHora] = useState("")

  // Controla si mostramos la lista o el detalle
  const [vista, setVista] = useState("lista")

  // Guarda el evento seleccionado
  const [eventoSeleccionado, setEventoSeleccionado] = useState(null)

  const [seccionDetalle, setSeccionDetalle] = useState("Resumen")
  const [analisis, setAnalisis] = useState("")
  const [analisisGuardados, setAnalisisGuardados] = useState([])
  
  const [resultado, setResultado] = useState("")
  const [resultadoGuardado, setResultadoGuardado] = useState("")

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
  // GUARDAR EVENTO
  // =====================================================

  async function guardarEvento(e) {

    e.preventDefault()

    try {

      const nuevoEvento = {

        correoRemitente: correoRemitente,
        destinatario: destinatario,
        archivos: archivos,
        asunto: asunto,
        clasificacion: clasificacion,
        fechaHora: fechaHora

      }


      const respuesta = await crearEvento(nuevoEvento)


      setEventos((eventosActuales) => [

        respuesta.data,

        ...eventosActuales

      ])


      // Limpiar formulario

      setCorreoRemitente("")
      setDestinatario("")
      setArchivos([])
      setAsunto("")
      setClasificacion("")
      setFechaHora("")


      // Cerrar formulario

      setMostrarFormulario(false)

    } catch (error) {

      console.error("Error al guardar evento:", error)

    }

  }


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

          )}


          {/* =================================================
              TABLA
              ================================================= */}

          <div
            className="tabla-eventos-container"
            aria-busy={eventosCargando}
            aria-label={eventosCargando ? 'Cargando eventos' : undefined}
          >

            <table className="tabla-eventos">


              {/* CABECERA */}

              <thead>

                <tr>

                  <th>
                    Identificación
                  </th>

                  <th>Remitente</th>

                  <th>
                    Destinatario
                  </th>

                  <th>
                    Asunto
                  </th>

                  <th>
                    Clasificación
                  </th>

                  <th>
                    Risk Score
                  </th>

                  <th>
                    Fecha y hora
                  </th>

                  <th className="col-detalle">
                    Detalle
                  </th>

                </tr>

              </thead>


              {/* DATOS */}

              <tbody>

                {eventosCargando && Array.from({ length: 5 }, (_, fila) => (
                  <tr key={`cargando-${fila}`} aria-hidden="true">
                    {Array.from({ length: 8 }, (_, columna) => (
                      <td key={columna}>
                        <GhostLoading className="tabla-ghost-cell" />
                      </td>
                    ))}
                  </tr>
                ))}

                {!eventosCargando && eventosFiltrados.map((evento) => (

                  <tr
                    key={evento.id}
                    className="fila-evento"
                    title="Ver detalle"
                    onClick={() => {
                      setEventoSeleccionado(evento)
                      setVista("detalle")
                    }}
                  >


                    <td>
                      {evento.codigo}
                    </td>


                    <td className="celda-truncada" title={evento.correoRemitente}>
                      {evento.correoRemitente}
                    </td>


                    <td className="celda-truncada" title={evento.destinatario}>
                      {evento.destinatario}
                    </td>


                    <td className="celda-truncada celda-asunto" title={evento.asunto}>
                      {evento.asunto}
                    </td>


                    <td>
                      {evento.clasificacion}
                    </td>


                    <td>
                      {evento.riskScore}
                    </td>



                    <td>
                      {evento.fechaHora}
                    </td>


                    {/* BOTÓN DETALLE */}

                    <td>

                      <button
                        className="btn-detalle"
                        onClick={(e) => {
                          e.stopPropagation()
                          setEventoSeleccionado(evento)
                          setVista("detalle")
                        }}
                      >
                        Ver Detalle
                      </button>

                    </td>


                  </tr>

                ))}

                {!eventosCargando && eventosFiltrados.length === 0 && (
                  <tr>
                    <td className="tabla-vacia" colSpan={8}>
                      No hay eventos registrados.
                    </td>
                  </tr>
                )}

              </tbody>

            </table>

          </div>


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
          
          {seccionDetalle === "Resumen" && (() => {
            const ev = eventoSeleccionado
            const score = ev.riskScore == null || ev.riskScore === '' ? null : Number(ev.riskScore)
            const nivel = score == null ? null
              : score <= 25 ? 'Bajo'
              : score <= 50 ? 'Medio'
              : score <= 75 ? 'Alto'
              : 'Crítico'
            const claseNivel = nivel ? nivel.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase() : 'ninguno'
            return (
            <div className="rs">
              {/* Cabecera: asunto, remitente y riesgo */}
              <div className="detalle-card rs-cabecera">
                <div className="rs-titulo">
                  <h2>{ev.asunto || 'Sin asunto'}</h2>
                  <p>
                    {ev.correoRemitente || 'Remitente no disponible'}
                    {ev.fechaHora && ` · ${new Date(ev.fechaHora).toLocaleString('es-PE')}`}
                  </p>
                </div>
                <div className="rs-riesgo">
                  <span className="ui-etiqueta">Risk Score</span>
                  <strong className="rs-score">
                    {score ?? '—'}<small>/100</small>
                  </strong>
                  <span className={`ui-nivel ui-nivel-${claseNivel}`}>
                    {nivel ? `Riesgo ${nivel.toLowerCase()}` : 'Sin evaluar'}
                  </span>
                </div>
              </div>

              <div className="rs-columnas">
                {/* Datos del correo */}
                <div className="detalle-card">
                  <h2>Información del correo</h2>
                  <dl className="ui-datos">
                    <dt>Remitente</dt><dd>{ev.correoRemitente || 'No disponible'}</dd>
                    <dt>Para</dt><dd>{ev.destinatario || 'No disponible'}</dd>
                    <dt>Fecha</dt>
                    <dd>{ev.fechaHora ? new Date(ev.fechaHora).toLocaleString('es-PE') : 'No disponible'}</dd>
                    <dt>Clasificación</dt><dd>{ev.clasificacion || 'No disponible'}</dd>
                    <dt>Código</dt><dd>{ev.codigo || 'No disponible'}</dd>
                    <dt>Adjuntos</dt><dd>{ev.archivos?.length ?? 0}</dd>
                    <dt>Enlaces</dt><dd>{ev.enlaces?.length ?? 0}</dd>
                  </dl>
                  <div className="rs-motivo">
<div className="motivo-container">

                <label htmlFor="motivo">
                  Motivo
                </label>

                <textarea
                  id="motivo"
                  placeholder="Escriba el motivo..."
                  rows="3"
                ></textarea>

                <button className="btn-guardar-motivo">
                  Guardar motivo
                </button>

              </div>
                  </div>
                </div>

                {/* Trabajo del analista */}
                <div className="detalle-card rs-analisis">
                  <h2>Resumen del análisis</h2>
{/* ÁREA PARA ESCRIBIR ANÁLISIS */}

<div className="analisis-input">

  <div className="analisis-icono">
    ✉
  </div>

  <textarea
    placeholder="Escriba su análisis..."
    rows="3"
    value={analisis}
    onChange={(e) => setAnalisis(e.target.value)}
  />

  <button
    type="button"
    className="btn-guardar-analisis"
    onClick={() => {

      if (analisis.trim() === "") {
        return
      }

      setAnalisisGuardados((anteriores) => [
        ...anteriores,
        analisis
      ])

      setAnalisis("")

    }}
  >
    Guardar
  </button>

</div>


{/* ANÁLISIS GUARDADOS */}

<div className="analisis-lista">

  {analisisGuardados.map((texto, index) => (

    <div
      className="analisis-guardado"
      key={index}
    >

      <div className="analisis-icono">
        ✉
      </div>

      <div className="analisis-texto">

        <strong>
          Análisis {index + 1}
        </strong>

        <p>
          {texto}
        </p>

      </div>

    </div>

  ))}

</div>

{/* RESULTADO */}

<div className="resultado-analisis">

  <h3>
    Resultado
  </h3>

  {!resultadoGuardado ? (

    <>
      <textarea
        placeholder="Escriba el resultado del análisis..."
        rows="4"
        value={resultado}
        onChange={(e) => setResultado(e.target.value)}
      ></textarea>

      <button
        type="button"
        className="btn-guardar-resultado"
        onClick={() => {

          if (resultado.trim() === "") {
            return
          }

          setResultadoGuardado(resultado)

        }}
      >
        Guardar resultado
      </button>
    </>

  ) : (

    <>

      {/* MISMO CUADRO DE TEXTO CON EL RESULTADO */}

      <textarea
        rows="4"
        value={resultadoGuardado}
        readOnly
      ></textarea>


      {/* MENSAJE DE GUARDADO */}

      <p className="mensaje-guardado">
        ✓ Resultado guardado
      </p>


      {/* OPCIONES */}

      <div className="resultado-acciones">

        <button
          type="button"
          className="btn-editar-resultado"
          onClick={() => {

            setResultado(resultadoGuardado)
            setResultadoGuardado("")

          }}
        >
          Editar
        </button>


        <button
          type="button"
          className="btn-borrar-resultado"
          onClick={() => {

            setResultado("")
            setResultadoGuardado("")

          }}
        >
          Borrar
        </button>

      </div>

    </>

  )}

</div>
                </div>
              </div>
            </div>
            )
          })()}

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
            <div className="detalle-recursos">

              <div className="detalle-card detalle-recursos-card">
                <h2>Archivos adjuntos</h2>

                {eventoSeleccionado.archivos?.length > 0 ? (
                  <div className="detalle-recursos-lista">
                    {eventoSeleccionado.archivos.map((archivo, index) => (
                      <div
                        className="detalle-recurso"
                        key={archivo.id || `${archivo.nombre}-${index}`}
                      >
                        <div className="detalle-recurso-icono" aria-hidden="true">
                          📎
                        </div>

                        <div className="detalle-recurso-contenido">
                          <strong>{archivo.nombre || "No disponible"}</strong>
                          <span>
                            Tipo: {archivo.tipo || "No disponible"}
                          </span>
                          <span>
                            Extensión: {archivo.extension || "No disponible"}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="detalle-recursos-vacio">
                    No hay archivos adjuntos.
                  </p>
                )}
              </div>

              <div className="detalle-card detalle-recursos-card">
                <h2>Enlaces</h2>

                {eventoSeleccionado.enlaces?.length > 0 ? (
                  <div className="detalle-recursos-lista">
                    {eventoSeleccionado.enlaces.map((enlace, index) => (
                      <div
                        className="detalle-recurso"
                        key={enlace.id || `${enlace.url}-${index}`}
                      >
                        <div className="detalle-recurso-icono" aria-hidden="true">
                          🔗
                        </div>

                        <div className="detalle-recurso-contenido">
                          {enlace.url ? (
                            <span
                              className="detalle-recurso-enlace"
                            >
                              {enlace.url}
                            </span>
                          ) : (
                            <strong>No disponible</strong>
                          )}
                          <span>
                            Dominio: {enlace.dominio || "No disponible"}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="detalle-recursos-vacio">
                    No hay enlaces.
                  </p>
                )}
              </div>

            </div>
          )}

</div>
)}


    </div>

  )

}

export default Eventos
