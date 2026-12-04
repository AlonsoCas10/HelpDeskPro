import { useEffect, useState } from 'react'
import { obtenerEstadoGmail, cambiarActivacionGmail } from '../../api/gmailApi'

// Estado de la integración con Gmail. Se usa desde Configuracion (no desde el panel)
// para consultar el estado al abrir Configuración y conservarlo al cambiar de sección.
export default function useIntegracionGmail(esAdministrador) {

  const [gmailActivo, setGmailActivo] = useState(false)
  const [gmailCargando, setGmailCargando] = useState(false)
  const [gmailError, setGmailError] = useState('')

  useEffect(() => {

    if (!esAdministrador) {
      return
    }

    let componenteActivo = true

    obtenerEstadoGmail()
      .then((respuesta) => {

        if (componenteActivo) {
          setGmailActivo(
            Boolean(respuesta.data.enabled)
          )
        }

      })
      .catch(() => {

        if (componenteActivo) {
          setGmailError(
            'No se pudo consultar el estado de Gmail.'
          )
        }

      })

    return () => {
      componenteActivo = false
    }

  }, [esAdministrador])


  const cambiarEstadoGmail = async (event) => {

    const nuevoEstado = event.target.checked
    const estadoAnterior = gmailActivo

    setGmailActivo(nuevoEstado)
    setGmailCargando(true)
    setGmailError('')

    try {

      const respuesta = await cambiarActivacionGmail(nuevoEstado)

      setGmailActivo(
        Boolean(respuesta.data.enabled)
      )

    } catch (error) {

      setGmailActivo(estadoAnterior)

      setGmailError(
        error.response?.data?.message ||
        'No se pudo actualizar la conexión de Gmail.'
      )

    } finally {

      setGmailCargando(false)

    }

  }

  return { gmailActivo, gmailCargando, gmailError, cambiarEstadoGmail }
}
