import { useState } from 'react'

// Análisis y resultado que el analista registra en la pestaña Resumen.
// Se usa desde Eventos (no desde el panel) para conservar lo escrito al cambiar de pestaña o de evento, como hasta ahora.
export default function useRegistroAnalisis() {
  const [analisis, setAnalisis] = useState("")
  const [analisisGuardados, setAnalisisGuardados] = useState([])
  const [resultado, setResultado] = useState("")
  const [resultadoGuardado, setResultadoGuardado] = useState("")

  return { analisis, setAnalisis, analisisGuardados, setAnalisisGuardados, resultado, setResultado, resultadoGuardado, setResultadoGuardado }
}
