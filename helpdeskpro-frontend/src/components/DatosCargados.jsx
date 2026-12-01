import { useEffect, useState } from 'react'
import '../App.css'
import { listarClientes, listarDeudores, listarFacturas } from '../api/contextoApi'
import { listarUsuariosCriticos } from '../api/configuracionApi'
import GhostLoading from './GhostLoading'
import './DatosCargados.css'

const siNo = (valor) => (valor ? 'Sí' : 'No')
const estado = (valor) => (valor ? 'Activo' : 'Inactivo')
const monto = (valor) =>
  valor === null || valor === undefined
    ? ''
    : Number(valor).toLocaleString('es-PE')
const moneda = (fila) => fila.moneda?.nombre ?? ''

const TABLAS = [
  {
    id: 'facturas',
    titulo: 'Facturas',
    cargar: listarFacturas,
    columnas: [
      { titulo: 'Numero de factura', valor: (fila) => fila.numeroFactura },
      { titulo: 'RUC cliente', valor: (fila) => fila.rucCliente },
      { titulo: 'RUC deudor', valor: (fila) => fila.rucDeudor },
      { titulo: 'Fecha de emision', valor: (fila) => fila.fechaEmision },
      { titulo: 'Fecha de vencimiento', valor: (fila) => fila.fechaVencimiento },
      { titulo: 'Moneda', valor: (fila) => fila.moneda },
      { titulo: 'Monto', valor: (fila) => monto(fila.monto) },
      { titulo: 'Estado', valor: (fila) => fila.estado },
      { titulo: 'Cuenta bancaria', valor: (fila) => fila.cuentaBancaria },
    ],
  },
  {
    id: 'clientes',
    titulo: 'Clientes',
    cargar: listarClientes,
    columnas: [
      { titulo: 'RUC', valor: (fila) => fila.ruc },
      { titulo: 'Razón social', valor: (fila) => fila.razonSocial },
      { titulo: 'Dominio autorizado', valor: (fila) => fila.dominioAutorizado },
      { titulo: 'Correo autorizado', valor: (fila) => fila.correoAutorizado },
      { titulo: 'Moneda', valor: moneda },
      { titulo: 'Monto semanal', valor: (fila) => monto(fila.montoSemanal) },
      { titulo: 'Monto diario', valor: (fila) => monto(fila.montoDiario) },
      { titulo: 'Monto promedio por operación', valor: (fila) => monto(fila.montoPromedioOperacion) },
      { titulo: 'Monto máximo', valor: (fila) => monto(fila.montoMaximo) },
      { titulo: 'Comisión', valor: (fila) => fila.comision },
      { titulo: 'Días operativos', valor: (fila) => fila.diasOperativos },
      { titulo: 'Tiempo de interrupción', valor: (fila) => fila.tiempoInterrupcion },
      { titulo: 'VIP', valor: (fila) => siNo(fila.vip) },
      { titulo: 'Estado', valor: (fila) => estado(fila.activo) },
    ],
  },
  {
    id: 'deudores',
    titulo: 'Deudores',
    cargar: listarDeudores,
    columnas: [
      { titulo: 'RUC', valor: (fila) => fila.ruc },
      { titulo: 'Razón social', valor: (fila) => fila.razonSocial },
      { titulo: 'Dominio autorizado', valor: (fila) => fila.dominioAutorizado },
      { titulo: 'Correo autorizado', valor: (fila) => fila.correoAutorizado },
      { titulo: 'Estado', valor: (fila) => estado(fila.activo) },
    ],
  },
  {
    id: 'criticos',
    titulo: 'Usuarios críticos',
    cargar: listarUsuariosCriticos,
    columnas: [
      { titulo: 'Nombre', valor: (fila) => fila.nombre },
      { titulo: 'Correo', valor: (fila) => fila.correo },
      { titulo: 'Área', valor: (fila) => fila.area },
    ],
  },
]

function DatosCargados() {

  const [resultados, setResultados] = useState(null)
  const [recarga, setRecarga] = useState(0)

  useEffect(() => {

    let componenteActivo = true

    // Cada tabla se consulta por separado: si una falla, las demás se muestran.
    Promise.allSettled(
      TABLAS.map((tabla) => tabla.cargar())
    ).then((respuestas) => {

      if (!componenteActivo) {
        return
      }

      setResultados(
        Object.fromEntries(
          respuestas.map((respuesta, indice) => [
            TABLAS[indice].id,
            respuesta.status === 'fulfilled' && Array.isArray(respuesta.value.data)
              ? { filas: respuesta.value.data }
              : { error: true },
          ])
        )
      )

    })

    return () => {
      componenteActivo = false
    }

  }, [recarga])


  return (

    <div className="asistente-datos">

      <div className="asistente-header">

        <h2>
          Datos cargados
        </h2>

        <p>
          Consulta de los datos de contexto guardados.
          Esta vista no permite modificarlos.
        </p>

        <button
          type="button"
          onClick={() => {
            setResultados(null)
            setRecarga((actual) => actual + 1)
          }}
        >
          Actualizar
        </button>

      </div>


      {TABLAS.map((tabla) => {

        const resultado = resultados?.[tabla.id]

        return (

          <section key={tabla.id}>

            <h3>
              {tabla.titulo}
              {resultado?.filas ? ` (${resultado.filas.length})` : ''}
            </h3>

            <div
              className="tabla-eventos-container tabla-scroll"
              aria-busy={!resultado}
              aria-label={!resultado ? `Cargando ${tabla.titulo.toLowerCase()}` : undefined}
            >

              <table className="tabla-eventos">

                <thead>
                  <tr>
                    {tabla.columnas.map((columna) => (
                      <th key={columna.titulo}>
                        {columna.titulo}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody>

                  {resultado?.filas?.map((fila) => (
                    <tr key={fila.id}>
                      {tabla.columnas.map((columna) => (
                        <td key={columna.titulo}>
                          {columna.valor(fila) || '—'}
                        </td>
                      ))}
                    </tr>
                  ))}

                  {!resultado && Array.from({ length: 4 }, (_, fila) => (
                    <tr key={`cargando-${fila}`} aria-hidden="true">
                      {tabla.columnas.map((columna) => (
                        <td key={columna.titulo}>
                          <GhostLoading className="tabla-ghost-cell" />
                        </td>
                      ))}
                    </tr>
                  ))}

                  {(resultado?.error || resultado?.filas.length === 0) && (
                    <tr>
                      <td
                        className="tabla-vacia"
                        colSpan={tabla.columnas.length}
                      >
                        {resultado?.error && 'No se pudieron consultar estos datos.'}
                        {resultado?.filas && 'No hay datos cargados.'}
                      </td>
                    </tr>
                  )}

                </tbody>

              </table>

            </div>

          </section>

        )

      })}

    </div>

  )

}

export default DatosCargados
