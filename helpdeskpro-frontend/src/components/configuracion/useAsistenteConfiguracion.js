import { useEffect, useState } from 'react'
import { obtenerConfiguracion, guardarConfiguracion as enviarConfiguracion, obtenerMonedas, reemplazarUsuariosCriticos } from '../../api/configuracionApi'
import { importarClientesVip, importarDeudores } from '../../api/contextoApi'
import { leerPrimeraHojaExcel } from '../../utils/excel'
import { normalizarEncabezado, valorCliente } from './datosExcel'

// Estado y lógica del Asistente de Configuración: datos de la empresa, lectura de los Excel
// (usuarios críticos, clientes, deudores) y guardado. La interfaz está en Configuracion.jsx.
export default function useAsistenteConfiguracion() {

  // ==========================================
  // INFORMACIÓN DE LA ORGANIZACIÓN
  // ==========================================

  const [nombreEmpresa, setNombreEmpresa] = useState('')
  const [configuracionExistente, setConfiguracionExistente] = useState(false)
  const [monedas, setMonedas] = useState([])
  const [monedaId, setMonedaId] = useState('')
  const [umbralMontoRelevante, setUmbralMontoRelevante] = useState('')
  const [cantidadColaboradores, setCantidadColaboradores] = useState('')
  const [areasCriticas, setAreasCriticas] = useState('')

  // ==========================================
  // USUARIOS DE ÁREAS CRÍTICAS
  // ==========================================

  const [archivoUsuarios, setArchivoUsuarios] = useState(null)
  const [usuariosExcel, setUsuariosExcel] = useState([])
  const [mostrarUsuariosExcel, setMostrarUsuariosExcel] = useState(false)

  // ==========================================
  // CONTEXTO OPERATIVO
  // ==========================================

  const [documentosRecibidosDiariamente, setDocumentosRecibidosDiariamente] = useState('')
  const [promedioOperacionesDiarias, setPromedioOperacionesDiarias] = useState('')

  // ==========================================
  // CLIENTES
  // ==========================================

  const [archivoClientes, setArchivoClientes] = useState(null)
  const [clientesExcel, setClientesExcel] = useState([])
  const [mostrarClientes, setMostrarClientes] = useState(false)

  // ==========================================
  // DEUDORES
  // ==========================================

  const [archivoDeudores, setArchivoDeudores] = useState(null)
  const [deudoresExcel, setDeudoresExcel] = useState([])
  const [mostrarDeudores, setMostrarDeudores] = useState(false)
  const [errorDeudoresExcel, setErrorDeudoresExcel] = useState('')

  // ==========================================
  // PERFIL DE RIESGO
  // ==========================================

  const [perdidaVipMin, setPerdidaVipMin] = useState('')
  const [perdidaVipMax, setPerdidaVipMax] = useState('')
  const [perdidaNoVipMin, setPerdidaNoVipMin] = useState('')
  const [perdidaNoVipMax, setPerdidaNoVipMax] = useState('')
  const [situacionesRiesgosas, setSituacionesRiesgosas] = useState("")


  useEffect(() => {

    let componenteActivo = true

    Promise.allSettled([
      obtenerMonedas(),
      obtenerConfiguracion(),
    ]).then(([respuestaMonedas, respuestaConfiguracion]) => {
        if (!componenteActivo) {
          return
        }

        const catalogo = (respuestaMonedas.status === 'fulfilled'
          ? respuestaMonedas.value.data ?? []
          : [])
          .map((moneda) => ({
            ...moneda,
            id: Number(
              moneda.id ??
              moneda.idMoneda ??
              moneda.monedaId
            ),
          }))
          .filter((moneda) => Number.isInteger(moneda.id))

        setMonedas(catalogo)

        const configuracion = respuestaConfiguracion.status === 'fulfilled'
          ? respuestaConfiguracion.value.data
          : null

        if (configuracion) {
          setConfiguracionExistente(true)
          setNombreEmpresa(configuracion.nombreEmpresa ?? '')
          setMonedaId(String(configuracion.moneda?.id ?? ''))
          setUmbralMontoRelevante(String(configuracion.umbralMontoRelevante ?? ''))
          setCantidadColaboradores(String(configuracion.cantidadColaboradores ?? ''))
          setAreasCriticas(configuracion.areasCriticas ?? '')
          setDocumentosRecibidosDiariamente(configuracion.documentosRecibidosDiariamente ?? '')
          setPromedioOperacionesDiarias(String(configuracion.promedioOperacionesDiarias ?? ''))
          setPerdidaVipMin(String(configuracion.perdidaMinVip ?? ''))
          setPerdidaVipMax(String(configuracion.perdidaMaxVip ?? ''))
          setPerdidaNoVipMin(String(configuracion.perdidaMinNoVip ?? ''))
          setPerdidaNoVipMax(String(configuracion.perdidaMaxNoVip ?? ''))
          setSituacionesRiesgosas(configuracion.situacionesRiesgosas ?? '')
        } else if (catalogo.length > 0) {
          setMonedaId(String(catalogo[0].id))
        }
      })

    return () => {
      componenteActivo = false
    }

  }, [])


  // ==========================================
  // LEER EXCEL DE USUARIOS
  // ==========================================

  const seleccionarExcelUsuarios = async (archivo) => {

    if (!archivo) return

    setArchivoUsuarios(archivo)
    setMostrarUsuariosExcel(false)
    setUsuariosExcel([])

    try {

      const datosExcel = await leerPrimeraHojaExcel(archivo)

      setUsuariosExcel(datosExcel)

    } catch (error) {

      console.error(
        "Error al leer el Excel de usuarios:",
        error
      )

      setArchivoUsuarios(null)
      setUsuariosExcel([])

      alert(
        "No se pudo leer el archivo Excel de usuarios."
      )

    }

  }


  // ==========================================
  // LEER EXCEL DE CLIENTES
  // ==========================================

  const seleccionarExcelClientes = async (archivo) => {

    if (!archivo) return

    setArchivoClientes(archivo)
    setMostrarClientes(false)
    setClientesExcel([])

    try {

      const datosExcel = await leerPrimeraHojaExcel(archivo)

      setClientesExcel(datosExcel)

    } catch (error) {

      console.error(
        "Error al leer el Excel de clientes:",
        error
      )

      setArchivoClientes(null)
      setClientesExcel([])

      alert(
        "No se pudo leer el archivo Excel de clientes."
      )

    }

  }


  // ==========================================
  // LEER EXCEL DE DEUDORES
  // ==========================================

  const seleccionarExcelDeudores = async (archivo) => {

    if (!archivo) return

    setArchivoDeudores(archivo)
    setMostrarDeudores(false)
    setDeudoresExcel([])
    setErrorDeudoresExcel('')

    try {

      const datosExcel = await leerPrimeraHojaExcel(archivo)

      if (datosExcel.length === 0) {
        throw new Error('El Excel de deudores no contiene registros.')
      }

      const encabezados = Object.keys(datosExcel[0])
      const tieneRucCliente = encabezados.some((encabezado) =>
        ['rucCliente', 'ruc cliente', 'ruc del cliente', 'ruc cliente relacionado']
          .some((alias) => normalizarEncabezado(alias) === normalizarEncabezado(encabezado))
      )

      if (!tieneRucCliente) {
        throw new Error('Agrega la columna "RUC Cliente" al Excel de deudores.')
      }

      const filaSinRucCliente = datosExcel.findIndex((deudor) =>
        !String(valorCliente(deudor, [
          'rucCliente',
          'ruc cliente',
          'ruc del cliente',
          'ruc cliente relacionado',
        ])).trim()
      )

      if (filaSinRucCliente >= 0) {
        throw new Error(`Falta el RUC Cliente en la fila ${filaSinRucCliente + 2}.`)
      }

      setDeudoresExcel(datosExcel)

    } catch (error) {

      console.error(
        "Error al leer el Excel de deudores:",
        error
      )

      setArchivoDeudores(null)
      setDeudoresExcel([])
      setErrorDeudoresExcel(error.message || 'No se pudo leer el archivo Excel de deudores.')

      alert(
        error.message || "No se pudo leer el archivo Excel de deudores."
      )

    }

  }


  // ==========================================
  // GUARDAR CONFIGURACIÓN
  // ==========================================

  const guardarConfiguracion = async () => {

    // ------------------------------------------
    // VALIDAR CAMPOS
    // ------------------------------------------

    if (
      !nombreEmpresa ||
      !monedaId ||
      !umbralMontoRelevante ||
      !cantidadColaboradores ||
      !areasCriticas ||
      !documentosRecibidosDiariamente ||
      !promedioOperacionesDiarias ||
      !perdidaVipMin ||
      !perdidaVipMax ||
      !perdidaNoVipMin ||
      !perdidaNoVipMax ||
      !situacionesRiesgosas
    ) {

      alert(
        "Completa todos los campos obligatorios antes de guardar."
      )

      return

    }

    // ------------------------------------------
    // VALIDAR PÉRDIDA VIP
    // ------------------------------------------

    if (
      Number(perdidaVipMax) <
      Number(perdidaVipMin)
    ) {

      alert(
        "La pérdida potencial máxima para clientes VIP no puede ser menor que la mínima."
      )

      return

    }


    // ------------------------------------------
    // VALIDAR PÉRDIDA NO VIP
    // ------------------------------------------

    if (
      Number(perdidaNoVipMax) <
      Number(perdidaNoVipMin)
    ) {

      alert(
        "La pérdida potencial máxima para clientes no VIP no puede ser menor que la mínima."
      )

      return

    }


    // ------------------------------------------
    // VALIDAR USUARIOS DEL EXCEL
    // ------------------------------------------

    const usuariosParaGuardar =
      usuariosExcel.map((usuario) => ({

        nombre: String(
          usuario.nombre ??
          usuario.Nombre ??
          ""
        ).trim(),

        correo: String(
          usuario.correo ??
          usuario.Correo ??
          ""
        ).trim(),

        area: String(
          usuario.area ??
          usuario.Area ??
          ""
        ).trim()

      }))


    if (
      (archivoUsuarios && usuariosParaGuardar.length === 0) ||
      usuariosParaGuardar.some(
        (usuario) =>
          !usuario.nombre ||
          !usuario.correo ||
          !usuario.area
      )
    ) {

      alert(
        "El Excel de usuarios debe contener las columnas nombre, correo y area, y todos los registros deben tener datos."
      )

      return

    }


    try {

      const idMoneda = Number(monedaId)

      if (!Number.isInteger(idMoneda)) {
        throw new Error(
          'La moneda seleccionada no tiene un identificador válido.'
        )
      }

      // ==========================================
      // 1. GUARDAR CONFIGURACIÓN GENERAL
      // ==========================================

      const respuestaConfiguracion =
        await enviarConfiguracion(
          {

            nombreEmpresa,

            moneda: {
              id: idMoneda
            },

            umbralMontoRelevante:
              Number(
                umbralMontoRelevante
              ),

            cantidadColaboradores:
              Number(
                cantidadColaboradores
              ),

            areasCriticas,

            documentosRecibidosDiariamente,

            promedioOperacionesDiarias:
              Number(
                promedioOperacionesDiarias
              ),

            perdidaMinVip:
              Number(
                perdidaVipMin
              ),

            perdidaMaxVip:
              Number(
                perdidaVipMax
              ),

            perdidaMinNoVip:
              Number(
                perdidaNoVipMin
              ),

            perdidaMaxNoVip:
              Number(
                perdidaNoVipMax
              ),

            situacionesRiesgosas

          }
        )


      const configuracionEmpresaId =
        respuestaConfiguracion.data.id


      // ==========================================
      // 2. GUARDAR USUARIOS CRÍTICOS
      // ==========================================

      if (archivoUsuarios) {
        await reemplazarUsuariosCriticos(configuracionEmpresaId, usuariosParaGuardar)
      }


      // ==========================================
      // 3. GUARDAR CLIENTES
      // ==========================================

      if (archivoClientes) {

        const datosClientes =
          new FormData()

        datosClientes.append(
          "archivo",
          archivoClientes
        )

        datosClientes.append(
          "configuracionEmpresaId",
          configuracionEmpresaId
        )

        await importarClientesVip(datosClientes)

      }


      // ==========================================
      // 4. GUARDAR DEUDORES
      // ==========================================

      if (archivoDeudores) {

        const datosDeudores =
          new FormData()

        datosDeudores.append(
          "archivo",
          archivoDeudores
        )

        await importarDeudores(datosDeudores)

      }


      // ==========================================
      // ÉXITO
      // ==========================================

      alert(
        "Configuración guardada correctamente."
      )
      setConfiguracionExistente(true)

    } catch (error) {

      console.error(
        "Error al guardar configuración:",
        error
      )

      console.error(
        "Respuesta del servidor:",
        error.response?.data
      )

      const respuesta = error.response?.data
      const detalle = typeof respuesta === 'object' && respuesta !== null
        ? [
            respuesta.message,
            respuesta.error,
            respuesta.status ? `HTTP ${respuesta.status}` : '',
            respuesta.path,
          ].filter(Boolean).join(' - ') || JSON.stringify(respuesta)
        : respuesta || error.message

      alert(
        `No se pudo guardar la configuración.\n\n${detalle}`
      )

    }

  }

  return {
    nombreEmpresa,
    setNombreEmpresa,
    configuracionExistente,
    setConfiguracionExistente,
    monedas,
    setMonedas,
    monedaId,
    setMonedaId,
    umbralMontoRelevante,
    setUmbralMontoRelevante,
    cantidadColaboradores,
    setCantidadColaboradores,
    areasCriticas,
    setAreasCriticas,
    archivoUsuarios,
    setArchivoUsuarios,
    usuariosExcel,
    setUsuariosExcel,
    mostrarUsuariosExcel,
    setMostrarUsuariosExcel,
    documentosRecibidosDiariamente,
    setDocumentosRecibidosDiariamente,
    promedioOperacionesDiarias,
    setPromedioOperacionesDiarias,
    archivoClientes,
    setArchivoClientes,
    clientesExcel,
    setClientesExcel,
    mostrarClientes,
    setMostrarClientes,
    archivoDeudores,
    setArchivoDeudores,
    deudoresExcel,
    setDeudoresExcel,
    mostrarDeudores,
    setMostrarDeudores,
    errorDeudoresExcel,
    setErrorDeudoresExcel,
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
  }
}
