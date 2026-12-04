// Búsqueda del listado de eventos (HU11), sin React: se puede probar con node --test.
// Busca el texto en el código, el remitente, el destinatario, el asunto y los nombres de adjuntos.

export function filtrarEventos(eventos, busqueda) {
  return eventos.filter((evento) => {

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
}
