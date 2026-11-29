import { useState } from 'react'
import { crearEvento } from '../../api/eventosApi'

// Estado y guardado del formulario de registro manual de eventos (POST /eventos, congelado: ver ideas-pendientes.md).
// Recibe setEventos para agregar el evento creado al listado.
export default function useFormularioEvento(setEventos) {

  const [mostrarFormulario, setMostrarFormulario] = useState(false)
  const [correoRemitente, setCorreoRemitente] = useState("")
  const [destinatario, setDestinatario] = useState("")
  const [archivos, setArchivos] = useState([])
  const [asunto, setAsunto] = useState("")
  const [clasificacion, setClasificacion] = useState("")
  const [fechaHora, setFechaHora] = useState("")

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

  return {
    mostrarFormulario, setMostrarFormulario,
    correoRemitente, setCorreoRemitente,
    destinatario, setDestinatario,
    archivos, setArchivos,
    asunto, setAsunto,
    clasificacion, setClasificacion,
    fechaHora, setFechaHora,
    guardarEvento,
  }
}
