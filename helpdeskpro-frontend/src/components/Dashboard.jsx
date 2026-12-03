
import '../App.css'
import Eventos from './Eventos'
import { useState, useEffect } from 'react'
import Configuracion from './Configuracion'
import { listarEventos } from '../api/eventosApi'
import { obtenerResumenImpacto } from '../api/impactoApi'
import GhostLoading from './GhostLoading'
import logo from '../assets/logo.png'
import './Dashboard.css'
import {
  LayoutDashboard,
  Mail,
  Bell,
  FileText,
  Settings,
  UserRound,
  LogOut,
  ShieldCheck
} from 'lucide-react'


const formatearMonto = (valor, moneda) => {
  const texto = Number(valor || 0).toLocaleString('es-PE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
  const simbolos = { PEN: 'S/', USD: 'US$', EUR: '€' }
  const simbolo = simbolos[String(moneda || '').toUpperCase()]
  return simbolo ? `${simbolo} ${texto}` : moneda ? `${texto} ${moneda}` : texto
}


function Dashboard({ usuario, cerrarSesion, esAdministrador }) {

  const [pagina, setPagina] = useState("panel")
  const [eventos, setEventos] = useState([])
  const [eventosCargando, setEventosCargando] = useState(true)
  const [resumenImpacto, setResumenImpacto] = useState(null)
  const [resumenCargando, setResumenCargando] = useState(true)

  useEffect(() => {
    let activo = true
    obtenerResumenImpacto()
      .then((respuesta) => { if (activo) setResumenImpacto(respuesta.data) })
      .catch((error) => console.error('Error al cargar el resumen de impacto financiero:', error))
      .finally(() => { if (activo) setResumenCargando(false) })
    return () => { activo = false }
  }, [])
  const eventosAltoRiesgo = eventos.filter((evento) => {
  const score = Number(evento.riskScore)

  return evento.riskScore != null &&
    Number.isFinite(score) &&
    score >= 51 &&
    score <= 100
}).length

const eventosCriticos = eventos.filter((evento) => {
  const score = Number(evento.riskScore)

  return evento.riskScore != null &&
    Number.isFinite(score) &&
    score >= 76 &&
    score <= 100
}).length

const scoresValidos = eventos
  .filter((evento) => {
    const score = Number(evento.riskScore)

    return evento.riskScore != null &&
      evento.riskScore !== "" &&
      Number.isFinite(score) &&
      score >= 0 &&
      score <= 100
  })
  .map((evento) => Number(evento.riskScore))

const riskScoreGeneral = scoresValidos.length > 0
  ? Math.round(
      scoresValidos.reduce((total, score) => total + score, 0) /
      scoresValidos.length
    )
  : null

  const eventosPorClasificacion = {
  bajo: 0,
  medio: 0,
  alto: 0,
  critico: 0
}

eventos.forEach((evento) => {
  if (evento.riskScore == null || evento.riskScore === "") {
    return
  }

  const score = Number(evento.riskScore)

  if (!Number.isFinite(score) || score < 0 || score > 100) {
    return
  }

  if (score <= 25) {
    eventosPorClasificacion.bajo++
  } else if (score <= 50) {
    eventosPorClasificacion.medio++
  } else if (score <= 75) {
    eventosPorClasificacion.alto++
  } else {
    eventosPorClasificacion.critico++
  }
})


const totalEventosClasificados = Object.values(
  eventosPorClasificacion
).reduce((total, cantidad) => total + cantidad, 0)

const porcentajesRiesgo = {
  bajo: totalEventosClasificados > 0
    ? (eventosPorClasificacion.bajo / totalEventosClasificados) * 100
    : 0,

  medio: totalEventosClasificados > 0
    ? (eventosPorClasificacion.medio / totalEventosClasificados) * 100
    : 0,

  alto: totalEventosClasificados > 0
    ? (eventosPorClasificacion.alto / totalEventosClasificados) * 100
    : 0,

  critico: totalEventosClasificados > 0
    ? (eventosPorClasificacion.critico / totalEventosClasificados) * 100
    : 0
}


const eventosRecientes = [...eventos]
  .sort((a, b) => {
    const fechaA = a.fechaHora
      ? new Date(a.fechaHora).getTime()
      : 0

    const fechaB = b.fechaHora
      ? new Date(b.fechaHora).getTime()
      : 0

    const tiempoA = Number.isFinite(fechaA) ? fechaA : 0
    const tiempoB = Number.isFinite(fechaB) ? fechaB : 0

    return tiempoB - tiempoA
  })
  .slice(0, 5)

useEffect(() => {
  let activo = true

  async function cargarEventos() {
    try {
      const respuesta = await listarEventos()

      if (activo) {
        setEventos(Array.isArray(respuesta.data) ? respuesta.data : [])
      }
    } catch (error) {
      console.error('Error al cargar eventos del Dashboard:', error)
    } finally {
      if (activo) {
        setEventosCargando(false)
      }
    }
  }

  // Una sola carga: con RDS cada consulta tarda segundos y repetirla cada 5 s saturaba el backend.
  cargarEventos()

  return () => {
    activo = false
  }
}, [])

  return (

    <div className="dashboard">

      {/* BARRA LATERAL */}

      <aside className="sidebar sidebar-moderna">

        <div className="sidebar-superior">

          {/* IDENTIDAD DE LA PLATAFORMA */}

          <div className="logo-dashboard">
            <img src={logo} alt="Logo FactSafe" />
          </div>

          <div className="sidebar-titulo">
            <span className="sidebar-etiqueta">FACTSAFE</span>
            <h2>Plataforma Principal</h2>
          </div>

          {/* NAVEGACIÓN */}

          <div className="sidebar-menu-titulo">
            MENÚ PRINCIPAL
          </div>

          <nav className="menu-dashboard">

            <button
              type="button"
              className={pagina === "panel" ? "menu-activo" : ""}
              onClick={() => setPagina("panel")}
            >
              <LayoutDashboard size={19} strokeWidth={1.8} />
              <span>Panel de control</span>
            </button>

            <button
              type="button"
              className={pagina === "eventos" ? "menu-activo" : ""}
              onClick={() => setPagina("eventos")}
            >
              <Mail size={19} strokeWidth={1.8} />
              <span>Eventos</span>
            </button>

            <button
              type="button"
              className="menu-no-disponible"
              disabled
              title="Módulo no disponible actualmente"
            >
              <Bell size={19} strokeWidth={1.8} />
              <span>Alertas</span>
              <small>Próximamente</small>
            </button>

            <button
              type="button"
              className="menu-no-disponible"
              disabled
              title="Módulo no disponible actualmente"
            >
              <FileText size={19} strokeWidth={1.8} />
              <span>Informes</span>
              <small>Próximamente</small>
            </button>

            <button
              type="button"
              className={pagina === "configuracion" ? "menu-activo" : ""}
              onClick={() => setPagina("configuracion")}
            >
              <Settings size={19} strokeWidth={1.8} />
              <span>Configuración</span>
            </button>

          </nav>
        </div>

        {/* PERFIL DEL USUARIO */}

        <div className="sidebar-bottom">

          <div className="perfil-usuario">

            <div className="perfil-avatar">
              <UserRound size={23} strokeWidth={1.7} />
            </div>

            <div className="perfil-informacion">
              <strong>{usuario.nombre}</strong>
              <span>{usuario.correo}</span>
            </div>

          </div>

          <div className="perfil-rol">
            <ShieldCheck size={15} strokeWidth={1.8} />
            <span>{esAdministrador ? "Administrador" : "Usuario"}</span>
          </div>

          <button
            type="button"
            className="cerrar-sesion"
            onClick={cerrarSesion}
          >
            <LogOut size={17} strokeWidth={1.8} />
            <span>Cerrar sesión</span>
          </button>

        </div>

      </aside>


      {/* CONTENIDO DEL DASHBOARD */}

      <main className="dashboard-content">

  {pagina === "panel" && (

    <>
      <h1>Dashboard General</h1>

      <p className="bienvenida">
        Bienvenido a FactSafe
      </p>

      <div className="dashboard-cards" aria-busy={eventosCargando}>

        <div className="dashboard-card">
        <h3>Eventos críticos</h3>
        <p>{eventosCargando ? <GhostLoading className="dashboard-ghost-value" /> : eventosCriticos}</p>
      </div>

        <div className="dashboard-card">
        <h3>Eventos de alto riesgo</h3>
        <p>{eventosCargando ? <GhostLoading className="dashboard-ghost-value" /> : eventosAltoRiesgo}</p>
      </div>

        <div className="dashboard-card">
        <h3>Eventos analizados</h3>
        <p>{eventosCargando ? <GhostLoading className="dashboard-ghost-value" /> : eventos.length}</p>
      </div>

        
        <div className="dashboard-card">
          <h3>Exposición potencial</h3>
          <p className="perdida-estimada-valor">
            {resumenCargando
              ? <GhostLoading className="dashboard-ghost-value" />
              : resumenImpacto?.incidenciasEstimables > 0
              ? formatearMonto(resumenImpacto.exposicionDirectaTotal, resumenImpacto.moneda)
              : "Sin datos"}
          </p>
        </div>


        <div className="dashboard-card">
        <h3>Risk Score general</h3>
        <p>
          {eventosCargando
            ? <GhostLoading className="dashboard-ghost-value" />
            : riskScoreGeneral !== null
            ? `${riskScoreGeneral}/100`
            : "Sin datos"}
        </p>
      </div>


      </div>

<div className="dashboard-graficos">

 <div className="dashboard-grafico">
  <h2>Eventos por clasificación</h2>

  {eventosCargando ? (
    <div className="dashboard-ghost-bars" aria-label="Cargando clasificación de eventos">
      {Array.from({ length: 4 }, (_, indice) => (
        <GhostLoading className="dashboard-ghost-bar" key={indice} />
      ))}
    </div>
  ) : <div className="grafico-barras">
    {[
      { nombre: "Bajo", cantidad: eventosPorClasificacion.bajo, color: "#22c55e" },
      { nombre: "Medio", cantidad: eventosPorClasificacion.medio, color: "#eab308" },
      { nombre: "Alto", cantidad: eventosPorClasificacion.alto, color: "#f97316" },
      { nombre: "Crítico", cantidad: eventosPorClasificacion.critico, color: "#ef4444" }
    ].map((item) => {
      const maximo = Math.max(
        1,
        ...Object.values(eventosPorClasificacion)
      )

      return (
        <div className="grafico-columna" key={item.nombre}>
          <span>{item.cantidad}</span>

          <div className="grafico-barra-contenedor">
            <div
              className="grafico-barra"
              style={{
                height: `${(item.cantidad / maximo) * 100}%`,
                backgroundColor: item.color
              }}
            />
          </div>

          <span>{item.nombre}</span>
        </div>
      )
    })}
  </div>}

 </div>

<div className="dashboard-grafico">
  <h2>Distribución de riesgos</h2>

  {eventosCargando ? (
    <GhostLoading className="dashboard-ghost-donut" />
  ) : totalEventosClasificados > 0 ? (
    <>
      <div
        className="grafico-circular"
        style={{
          background: `conic-gradient(
            #22c55e 0% ${porcentajesRiesgo.bajo}%,
            #eab308 ${porcentajesRiesgo.bajo}% ${porcentajesRiesgo.bajo + porcentajesRiesgo.medio}%,
            #f97316 ${porcentajesRiesgo.bajo + porcentajesRiesgo.medio}% ${porcentajesRiesgo.bajo + porcentajesRiesgo.medio + porcentajesRiesgo.alto}%,
            #ef4444 ${porcentajesRiesgo.bajo + porcentajesRiesgo.medio + porcentajesRiesgo.alto}% 100%
          )`
        }}
      >
        <div className="grafico-circular-centro">
          <strong>{totalEventosClasificados}</strong>
          <span>Eventos</span>
        </div>
      </div>

      <div className="grafico-leyenda">
        <span>Bajo: {eventosPorClasificacion.bajo}</span>
        <span>Medio: {eventosPorClasificacion.medio}</span>
        <span>Alto: {eventosPorClasificacion.alto}</span>
        <span>Crítico: {eventosPorClasificacion.critico}</span>
      </div>
    </>
  ) : (
    <p>Sin datos de riesgo disponibles</p>
  )}
</div>


<div className="dashboard-grafico">
  <h2>Pérdida potencial estimada</h2>

  {resumenCargando ? (
    <div className="dashboard-ghost-bars" aria-label="Cargando impacto financiero">
      {Array.from({ length: 3 }, (_, indice) => (
        <GhostLoading className="dashboard-ghost-bar" key={indice} />
      ))}
    </div>
  ) : !resumenImpacto || resumenImpacto.incidenciasEstimables === 0 ? (
    <div className="grafico-sin-datos">
      <p>Aún no hay impacto estimable</p>
      <span>
        Se calcula cuando un correo se correlaciona con un cliente
        cargado en Data Helper (por ejemplo, mencionando su RUC).
      </span>
    </div>
  ) : (
    <div className="impacto-dashboard">
      {(() => {
        const r = resumenImpacto
        const total = Number(r.exposicionDirectaTotal || 0)
        const altoCritico = Number(r.exposicionRiesgoAltoCritico || 0)
        const porcentajeAlto = total > 0 ? Math.round((altoCritico / total) * 100) : 0
        const cobertura = r.incidenciasTotales > 0
          ? Math.round((r.incidenciasEstimables / r.incidenciasTotales) * 100)
          : 0
        const maximo = Math.max(1, ...r.porNivelRiesgo.map((n) => Number(n.exposicionDirecta)))
        const colores = { Bajo: '#22c55e', Medio: '#eab308', Alto: '#f97316', 'Crítico': '#ef4444' }
        const principal = r.porCliente?.[0]
        return (
          <>
            <div className="impacto-dashboard-totales">
              <div>
                <span>Exposición potencial total</span>
                <strong>{formatearMonto(total, r.moneda)}</strong>
              </div>
              <div>
                <span>En correos de riesgo alto o crítico</span>
                <strong>{formatearMonto(altoCritico, r.moneda)}</strong>
                <small>{porcentajeAlto} % del total</small>
              </div>
              <div>
                <span>Correos con exposición estimable</span>
                <strong>{r.incidenciasEstimables} de {r.incidenciasTotales}</strong>
                <small>
                  Los otros {r.incidenciasTotales - r.incidenciasEstimables} no identifican
                  a un cliente cargado ({cobertura} % cubierto)
                </small>
              </div>
            </div>

            <div className="impacto-dashboard-niveles">
              <span className="impacto-dashboard-subtitulo">
                Exposición directa según el nivel de riesgo del correo
              </span>
              {r.porNivelRiesgo.map((n) => (
                <div className="impacto-dashboard-fila" key={n.nivel}>
                  <span className="impacto-dashboard-etiqueta">{n.nivel} ({n.incidencias})</span>
                  <div className="impacto-dashboard-barra-fondo">
                    <div
                      className="impacto-dashboard-barra"
                      style={{
                        width: `${(Number(n.exposicionDirecta) / maximo) * 100}%`,
                        background: colores[n.nivel],
                      }}
                    />
                  </div>
                  <span className="impacto-dashboard-monto">
                    {formatearMonto(n.exposicionDirecta, r.moneda)}
                  </span>
                </div>
              ))}
            </div>

            <p className="impacto-dashboard-nota">
              {principal && Number(principal.exposicionDirecta) > 0 && (
                <>
                  Mayor exposición: <strong>{principal.cliente}</strong>{' '}
                  ({formatearMonto(principal.exposicionDirecta, r.moneda)}).{' '}
                </>
              )}
              La exposición solo se estima en correos cuyo cliente se identificó.
              Son estimaciones potenciales, no pérdidas confirmadas.
            </p>
          </>
        )
      })()}
    </div>
  )}
</div>


<div className="dashboard-eventos-recientes">

  <div className="eventos-recientes-header">
    <h2>Eventos recientes</h2>

    <button
      type="button"
      onClick={() => setPagina("eventos")}
    >
      Ver todos los eventos →
    </button>
  </div>

  <div className="eventos-recientes-tabla-contenedor">
    <table className="eventos-recientes-tabla">
      <thead>
        <tr>
          <th>ID</th>
          <th>Remitente</th>
          <th>Asunto</th>
          <th>Clasificación</th>
          <th>Risk Score</th>
        </tr>
      </thead>

      <tbody>
        {eventosCargando && Array.from({ length: 5 }, (_, fila) => (
          <tr key={`cargando-${fila}`} aria-hidden="true">
            {Array.from({ length: 5 }, (_, columna) => (
              <td key={columna}>
                <GhostLoading className="dashboard-ghost-table-cell" />
              </td>
            ))}
          </tr>
        ))}

        {!eventosCargando && eventosRecientes.map((evento) => {
          const score = Number(evento.riskScore)

          const scoreValido =
            evento.riskScore != null &&
            evento.riskScore !== "" &&
            Number.isFinite(score) &&
            score >= 0 &&
            score <= 100

          const importancia = !scoreValido
            ? "Sin evaluar"
            : score <= 25
              ? "Bajo"
              : score <= 50
                ? "Medio"
                : score <= 75
                  ? "Alto"
                  : "Crítico"

          return (
            <tr key={evento.id}>
              <td>{evento.codigo || "—"}</td>
              <td>{evento.correoRemitente || evento.remitente || "—"}</td>
              <td>{evento.asunto || "—"}</td>
              <td>
                <span className={`evento-clasificacion evento-clasificacion-${!scoreValido ? 'desconocido' : score <= 25 ? 'bajo' : score <= 50 ? 'medio' : score <= 75 ? 'alto' : 'critico'}`}>
                  {importancia}
                </span>
              </td>
              <td>
                {scoreValido ? `${score}/100` : "\u2014"}
              </td>
            </tr>
          )
        })}

        {!eventosCargando && eventosRecientes.length === 0 && (
          <tr>
            <td colSpan={5}>
              No hay eventos registrados.
            </td>
          </tr>
        )}
      </tbody>
    </table>
  </div>

</div>


</div>           

    </>

  )}

  {pagina === "eventos" && (
    <Eventos />
  )}

  {pagina === "configuracion" && (
    <Configuracion esAdministrador={esAdministrador} />
  )}

</main>

    </div>

  )
}

export default Dashboard