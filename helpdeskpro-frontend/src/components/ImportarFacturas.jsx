
import { useState } from 'react'
import * as XLSX from 'xlsx'
import SelectorExcel from './SelectorExcel'

function ImportarFacturas({
    archivo,
    setArchivo,
    mensaje,
    tipoMensaje,
    setMensaje
}) {
    const [facturas, setFacturas] = useState([])
    const [mostrarDatos, setMostrarDatos] = useState(true)

    const columnas = [
        'numeroFactura',
        'rucCliente',
        'rucDeudor',
        'fechaEmision',
        'fechaVencimiento',
        'moneda',
        'monto',
        'estado',
        'cuentaBancaria'
    ]

    const seleccionarArchivo = async (seleccionado) => {
        if (!seleccionado) return

        try {
            const datos = await seleccionado.arrayBuffer()

            const libro = XLSX.read(datos, {
                type: 'array',
                cellDates: true
            })

            if (!libro.SheetNames.length) {
                throw new Error('El archivo no contiene hojas.')
            }

            const primeraHoja = libro.Sheets[libro.SheetNames[0]]

            const registros = XLSX.utils.sheet_to_json(
                primeraHoja,
                { defval: '' }
            )

            if (registros.length === 0) {
                throw new Error('El archivo Excel no contiene registros.')
            }

            const encabezados = Object.keys(registros[0])

            const faltantes = columnas.filter((columna) =>
                !encabezados.some(
                    (encabezado) =>
                        encabezado.trim().toLowerCase() === columna.toLowerCase()
                )
            )

            if (faltantes.length > 0) {
                throw new Error(
                    'Faltan estas columnas en el Excel: ' +
                    faltantes.join(', ')
                )
            }

            setArchivo(seleccionado)
            setFacturas(registros)
            setMostrarDatos(true)
            setMensaje?.('')

        } catch (error) {
            console.error('Error leyendo Excel de facturas:', error)
            alert(error.message || 'No se pudo leer el archivo Excel de facturas.')
        }
    }

    const mostrarValor = (valor) => {
        if (valor instanceof Date) {
            return valor.toLocaleDateString('es-PE')
        }

        return valor === null || valor === undefined
            ? ''
            : String(valor)
    }

    return (
        <div className="asistente-campo">
            <label>Facturas</label>

            <SelectorExcel
                id="excel-facturas"
                archivo={archivo}
                onArchivoSeleccionado={seleccionarArchivo}
                descripcion="Carga el Excel con las facturas de tu empresa. Debe incluir los datos del cliente, deudor y operación."
            />

            {facturas.length > 0 && (
                <>
                    <button
                        type="button"
                        className="boton-secundario"
                        onClick={() => setMostrarDatos(!mostrarDatos)}
                    >
                        {mostrarDatos ? 'Ocultar datos' : 'Visualizar datos'}
                    </button>

                    {mostrarDatos && (
                        <div className="clientes-tabla-container">
                            <table className="clientes-tabla">
                                <thead>
                                    <tr>
                                        {columnas.map((columna) => (
                                            <th key={columna}>{columna}</th>
                                        ))}
                                    </tr>
                                </thead>

                                <tbody>
                                    {facturas.map((factura, index) => (
                                        <tr key={index}>
                                            {columnas.map((columna) => {
                                                const encabezado = Object.keys(factura).find(
                                                    (key) =>
                                                        key.trim().toLowerCase() === columna.toLowerCase()
                                                )

                                                return (
                                                    <td key={columna}>
                                                        {mostrarValor(
                                                            encabezado ? factura[encabezado] : ''
                                                        )}
                                                    </td>
                                                )
                                            })}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </>
            )}

            {mensaje && (
                <p
                    role="alert"
                    className={
                        tipoMensaje === 'success'
                            ? 'mensaje-exito'
                            : 'integraciones-error'
                    }
                >
                    {mensaje}
                </p>
            )}
        </div>
    )
}

export default ImportarFacturas
