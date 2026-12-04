package com.helpdeskpro.helpdeskpro_backend.contexto;

import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.DataFormatter;
import org.apache.poi.ss.usermodel.Row;

import java.text.Normalizer;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

/**
 * Lectura común de archivos Excel de carga (clientes VIP, deudores).
 * Los encabezados se comparan normalizados: sin tildes, sin espacios ni símbolos y en minúsculas.
 */
public final class ExcelUtils {

    private ExcelUtils() {
    }

    /** Texto de una celda tal como se ve en Excel, sin espacios al borde; "" si la celda no existe. */
    public static String obtenerTexto(Cell celda, DataFormatter formatter) {
        if (celda == null) {
            return "";
        }
        return formatter.formatCellValue(celda).trim();
    }

    /** Encabezado normalizado → índice de columna. */
    public static Map<String, Integer> construirMapaColumnas(Row encabezados, DataFormatter formatter) {
        Map<String, Integer> columnas = new HashMap<>();
        if (encabezados == null) {
            return columnas;
        }
        for (Cell celda : encabezados) {
            String encabezado = normalizar(obtenerTexto(celda, formatter));
            if (!encabezado.isEmpty()) {
                columnas.put(encabezado, celda.getColumnIndex());
            }
        }
        return columnas;
    }

    /**
     * Texto de la primera columna que coincida con alguno de los nombres.
     * Si ninguna coincide, usa {@code indiceAnterior} (formato de columnas fijo); si es negativo, devuelve "".
     */
    public static String obtenerTexto(
            Row fila,
            Map<String, Integer> columnas,
            DataFormatter formatter,
            int indiceAnterior,
            String... nombres) {
        for (String nombre : nombres) {
            Integer indice = columnas.get(normalizar(nombre));
            if (indice != null) {
                return obtenerTexto(fila.getCell(indice), formatter);
            }
        }
        return indiceAnterior < 0
                ? ""
                : obtenerTexto(fila.getCell(indiceAnterior), formatter);
    }

    public static boolean tieneColumna(Map<String, Integer> columnas, String... nombres) {
        for (String nombre : nombres) {
            if (columnas.containsKey(normalizar(nombre))) {
                return true;
            }
        }
        return false;
    }

    public static String normalizar(String valor) {
        return Normalizer.normalize(valor == null ? "" : valor, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .replaceAll("[^a-zA-Z0-9]", "")
                .toLowerCase(Locale.ROOT);
    }
}
