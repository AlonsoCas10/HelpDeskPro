
function SelectorExcel({
    id,
    archivo,
    onArchivoSeleccionado,
    descripcion = 'Carga tu archivo Excel.',
    accept = '.xlsx,.xls'
}) {
    const procesarArchivo = (seleccionado) => {
        if (!seleccionado) return

        const extension = seleccionado.name.split('.').pop().toLowerCase()

        if (!['xlsx', 'xls'].includes(extension)) {
            alert('Selecciona un archivo Excel válido (.xlsx o .xls).')
            return
        }

        onArchivoSeleccionado(seleccionado)
    }

    return (
        <div className="excel-selector">
            <input
                type="file"
                id={id}
                accept={accept}
                className="excel-input-oculto"
                onChange={(e) => {
                    procesarArchivo(e.target.files?.[0])
                    e.target.value = ''
                }}
            />

            <label
                htmlFor={id}
                className="excel-dropzone"
                onDragOver={(e) => {
                    e.preventDefault()
                    e.currentTarget.classList.add('excel-dropzone-activa')
                }}
                onDragLeave={(e) => {
                    e.currentTarget.classList.remove('excel-dropzone-activa')
                }}
                onDrop={(e) => {
                    e.preventDefault()
                    e.currentTarget.classList.remove('excel-dropzone-activa')
                    procesarArchivo(e.dataTransfer.files?.[0])
                }}
            >
                <div className="excel-icono">
                    <span>↑</span>
                </div>

                <strong>Arrastra tu archivo Excel aquí</strong>

                <span className="excel-descripcion">
                    {descripcion}
                </span>

                <span className="excel-formatos">
                    Formatos permitidos: XLSX y XLS
                </span>

                <span className="excel-boton">
                    Seleccionar archivo
                </span>
            </label>

            {archivo && (
                <div className="excel-archivo-seleccionado">
                    <div className="excel-archivo-icono">XLS</div>

                    <div className="excel-archivo-info">
                        <strong>{archivo.name}</strong>
                        <span>Archivo listo para importar</span>
                    </div>

                    <span className="excel-archivo-estado">
                        ✓ Seleccionado
                    </span>
                </div>
            )}
        </div>
    )
}

export default SelectorExcel
