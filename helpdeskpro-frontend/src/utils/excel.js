import * as XLSX from 'xlsx'

// Lee la primera hoja de un archivo Excel/CSV y devuelve sus filas como objetos
// (claves = encabezados; celdas vacías como ""). Lanza un error si el archivo no tiene hojas.
export async function leerPrimeraHojaExcel(archivo) {
  const datos = await archivo.arrayBuffer()
  const libro = XLSX.read(datos, { type: 'array' })

  if (!libro.SheetNames.length) {
    throw new Error('El archivo no contiene hojas.')
  }

  const hoja = libro.Sheets[libro.SheetNames[0]]
  return XLSX.utils.sheet_to_json(hoja, { defval: '' })
}
