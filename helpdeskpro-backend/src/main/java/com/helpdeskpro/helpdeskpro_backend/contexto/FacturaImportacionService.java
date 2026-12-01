package com.helpdeskpro.helpdeskpro_backend.contexto;

import org.apache.poi.ss.usermodel.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.time.format.ResolverStyle;
import java.util.*;
import java.io.IOException;

@Service
public class FacturaImportacionService {

    private final FacturaSimuladaRepository repository;

    private static final List<String> COLUMNAS = List.of(
        "numeroFactura", "rucCliente", "rucDeudor",
        "fechaEmision", "fechaVencimiento", "moneda",
        "monto", "estado", "cuentaBancaria"
    );

    public FacturaImportacionService(FacturaSimuladaRepository repository) {
        this.repository = repository;
    }

    @Transactional
    public Map<String, Object> importar(MultipartFile archivo) {

        if (archivo.isEmpty()) {
            throw error("El archivo esta vacio.");
        }

        if (archivo.getSize() > 10 * 1024 * 1024) {
            throw error("El archivo supera los 10 MB.");
        }

        String nombre = Optional.ofNullable(archivo.getOriginalFilename())
            .orElse("").toLowerCase(Locale.ROOT);

        if (!nombre.endsWith(".xlsx") && !nombre.endsWith(".xls")) {
            throw error("Solo se permiten archivos Excel.");
        }

        List<FacturaSimulada> facturas = new ArrayList<>();
        Set<List<String>> claves = new HashSet<>();

        for (FacturaSimulada existente : repository.findAll()) {
            if (existente.getRucCliente() != null &&
                existente.getNumeroFactura() != null) {
                claves.add(clave(
                    existente.getRucCliente(),
                    existente.getNumeroFactura()
                ));
            }
        }

        try (Workbook libro = WorkbookFactory.create(archivo.getInputStream())) {

            if (libro.getNumberOfSheets() == 0) {
                throw error("El archivo no contiene hojas.");
            }

            Sheet hoja = libro.getSheetAt(0);
            Row encabezado = hoja.getRow(0);
            DataFormatter formato = new DataFormatter(Locale.US);

            if (encabezado == null) {
                throw error("No se encontraron encabezados.");
            }

            Map<String, Integer> indices = new HashMap<>();

            for (Cell celda : encabezado) {
                String campo = formato.formatCellValue(celda)
                    .trim().toLowerCase(Locale.ROOT);
                if (!campo.isEmpty() &&
                    indices.putIfAbsent(campo, celda.getColumnIndex()) != null) {
                    throw error("Encabezado duplicado: " + campo);
                }
            }

            for (String columna : COLUMNAS) {
                if (!indices.containsKey(columna.toLowerCase(Locale.ROOT))) {
                    throw error("Falta la columna: " + columna);
                }
            }

            if (hoja.getLastRowNum() > 10000) {
                throw error("El maximo permitido es 10000 filas.");
            }

            for (int i = 1; i <= hoja.getLastRowNum(); i++) {

                Row fila = hoja.getRow(i);

                if (fila == null) continue;

                boolean vacia = true;

                for (Cell celda : fila) {
                    if (!formato.formatCellValue(celda).isBlank()) {
                        vacia = false;
                        break;
                    }
                }

                if (vacia) continue;

                try {
                    FacturaSimulada factura = new FacturaSimulada();

                    factura.setNumeroFactura(texto(fila, indices, "numeroFactura", formato));
                    factura.setRucCliente(texto(fila, indices, "rucCliente", formato));
                    factura.setRucDeudor(texto(fila, indices, "rucDeudor", formato));

                    if (!factura.getRucCliente().matches("\\d{11}") ||
                        !factura.getRucDeudor().matches("\\d{11}")) {
                        throw error("Los RUC deben contener 11 digitos.");
                    }

                    factura.setFechaEmision(fecha(fila, indices, "fechaEmision", formato));
                    factura.setFechaVencimiento(fecha(fila, indices, "fechaVencimiento", formato));

                    if (factura.getFechaVencimiento().isBefore(factura.getFechaEmision())) {
                        throw error("La fecha de vencimiento es anterior a la emision.");
                    }

                    factura.setMoneda(texto(fila, indices, "moneda", formato).toUpperCase(Locale.ROOT));

                    Cell celdaMonto = celda(fila, indices, "monto");

                    BigDecimal monto = celdaMonto != null &&
                        celdaMonto.getCellType() == CellType.NUMERIC
                        ? BigDecimal.valueOf(celdaMonto.getNumericCellValue())
                        : new BigDecimal(texto(fila, indices, "monto", formato));

                    if (monto.signum() <= 0) {
                        throw error("El monto debe ser mayor que cero.");
                    }

                    factura.setMonto(monto);
                    factura.setEstado(texto(fila, indices, "estado", formato));
                    factura.setCuentaBancaria(texto(fila, indices, "cuentaBancaria", formato));

                    if (!claves.add(clave(
                        factura.getRucCliente(),
                        factura.getNumeroFactura()
                    ))) {
                        throw error("Factura duplicada: " + factura.getNumeroFactura());
                    }

                    facturas.add(factura);

                } catch (RuntimeException e) {
                    String detalle = e instanceof ResponseStatusException r
                        ? r.getReason() : "Monto, fecha o dato invalido.";

                    throw error("Fila " + (i + 1) + ": " + detalle);
                }
            }

        } catch (ResponseStatusException e) {
            throw e;
        } catch (IOException | RuntimeException e) {
            throw error("No se pudo procesar el archivo Excel.");
        }

        if (facturas.isEmpty()) {
            throw error("No se encontraron facturas para importar.");
        }

        repository.saveAllAndFlush(facturas);

        return Map.of(
            "mensaje", "Facturas importadas correctamente.",
            "totalImportadas", facturas.size()
        );
    }

    private List<String> clave(String ruc, String numero) {
        return List.of(
            ruc.trim(),
            numero.trim().toUpperCase(Locale.ROOT)
        );
    }

    private Cell celda(Row fila, Map<String, Integer> indices, String campo) {
        return fila.getCell(indices.get(campo.toLowerCase(Locale.ROOT)));
    }

    private String texto(
        Row fila, Map<String, Integer> indices,
        String campo, DataFormatter formato
    ) {
        Cell celda = celda(fila, indices, campo);

        if (celda != null && celda.getCellType() == CellType.FORMULA) {
            throw error("No se permiten formulas en " + campo);
        }

        String valor = celda == null ? "" :
            formato.formatCellValue(celda).trim();

        if (valor.isEmpty()) {
            throw error("Campo obligatorio: " + campo);
        }

        if (valor.length() > 255) {
            throw error("Campo demasiado largo: " + campo);
        }

        return valor;
    }

    private LocalDate fecha(
        Row fila, Map<String, Integer> indices,
        String campo, DataFormatter formato
    ) {
        Cell celda = celda(fila, indices, campo);

        if (celda != null &&
            celda.getCellType() == CellType.NUMERIC &&
            DateUtil.isCellDateFormatted(celda)) {
            return celda.getLocalDateTimeCellValue().toLocalDate();
        }

        String valor = texto(fila, indices, campo, formato);

        for (String patron : List.of("d/M/uuuu", "uuuu-MM-dd", "d-M-uuuu")) {
            try {
                return LocalDate.parse(valor,
                    DateTimeFormatter.ofPattern(patron)
                        .withResolverStyle(ResolverStyle.STRICT));
            } catch (RuntimeException ignored) {
            }
        }

        throw error("Fecha invalida en " + campo);
    }

    private ResponseStatusException error(String mensaje) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, mensaje);
    }
}