package com.helpdeskpro.helpdeskpro_backend.service;

import com.helpdeskpro.helpdeskpro_backend.model.Deudor;
import com.helpdeskpro.helpdeskpro_backend.model.Cliente;
import com.helpdeskpro.helpdeskpro_backend.model.ClienteDeudor;
import com.helpdeskpro.helpdeskpro_backend.repository.ConfiguracionEmpresaRepository;
import com.helpdeskpro.helpdeskpro_backend.repository.ClienteDeudorRepository;
import com.helpdeskpro.helpdeskpro_backend.repository.ClienteRepository;
import com.helpdeskpro.helpdeskpro_backend.repository.DeudorRepository;

import org.apache.poi.ss.usermodel.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.util.Optional;
import java.text.Normalizer;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

@Service
public class ExcelDeudorService {

    private final DeudorRepository repository;
    private final ClienteRepository clienteRepository;
    private final ClienteDeudorRepository clienteDeudorRepository;
        private final ConfiguracionEmpresaRepository configuracionEmpresaRepository;

    public ExcelDeudorService(
            DeudorRepository repository,
            ClienteRepository clienteRepository,
                        ClienteDeudorRepository clienteDeudorRepository,
                        ConfiguracionEmpresaRepository configuracionEmpresaRepository) {
        this.repository = repository;
        this.clienteRepository = clienteRepository;
        this.clienteDeudorRepository = clienteDeudorRepository;
                this.configuracionEmpresaRepository = configuracionEmpresaRepository;
    }

        @Transactional(rollbackFor = Exception.class)
    public int importarDeudores(
            MultipartFile archivo) throws Exception {

        System.out.println(
                "===== IMPORTANDO EXCEL DE DEUDORES ====="
        );

        int procesados = 0;

        configuracionEmpresaRepository.findFirstByOrderByIdAsc()
                .ifPresent(configuracion -> {
                    var relacionesActuales = clienteDeudorRepository
                            .findByCliente_ConfiguracionEmpresa_Id(configuracion.getId());
                    relacionesActuales.forEach(relacion ->
                            relacion.getDeudor().setActivo(false));
                    repository.saveAll(relacionesActuales.stream()
                            .map(ClienteDeudor::getDeudor)
                            .distinct()
                            .toList());
                    clienteDeudorRepository.deleteAll(relacionesActuales);
                });

        Workbook workbook =
                WorkbookFactory.create(
                        archivo.getInputStream()
                );

        try {

            // ==========================================
            // PRIMERA HOJA DEL EXCEL
            // ==========================================

            Sheet hoja = workbook.getSheetAt(0);

            DataFormatter formatter =
                    new DataFormatter();
            Map<String, Integer> columnas = construirMapaColumnas(
                    hoja.getRow(0),
                    formatter);

            if (!tieneColumna(columnas,
                    "rucCliente", "ruc cliente", "ruc del cliente", "ruc cliente relacionado")) {
                throw new IllegalArgumentException(
                        "El Excel debe incluir la columna RUC Cliente.");
            }

            System.out.println(
                    "Cantidad de filas: "
                            + hoja.getLastRowNum()
            );


            // ==========================================
            // RECORRER FILAS
            // ==========================================

            // Fila 0 = encabezados
            for (int i = 1;
                 i <= hoja.getLastRowNum();
                 i++) {

                Row fila = hoja.getRow(i);

                if (fila == null) {
                    continue;
                }

                System.out.println(
                        "Procesando fila: " + i
                );


                // ==========================================
                // LEER COLUMNAS DEL EXCEL
                // ==========================================

                String ruc = obtenerTexto(fila, columnas, formatter, 0, "ruc");
                String razonSocial = obtenerTexto(
                        fila, columnas, formatter, 1, "razonSocial", "razon social");
                String dominioAutorizado = obtenerTexto(
                        fila, columnas, formatter, 2, "dominioAutorizado", "dominio autorizado");
                String correoAutorizado = obtenerTexto(
                        fila, columnas, formatter, 3, "correoAutorizado", "correo autorizado");
                String estadoTexto = obtenerTexto(
                        fila, columnas, formatter, 4, "activo", "estado");
                String rucCliente = obtenerTexto(
                        fila, columnas, formatter, -1,
                        "rucCliente", "ruc cliente", "ruc del cliente", "ruc cliente relacionado");

                if (ruc.isEmpty() && razonSocial.isEmpty() && dominioAutorizado.isEmpty()
                        && correoAutorizado.isEmpty() && estadoTexto.isEmpty()
                        && rucCliente.isEmpty()) {
                    continue;
                }

                if (rucCliente.isEmpty()) {
                    throw new IllegalArgumentException(
                            "Fila " + (i + 1) + ": falta el RUC del cliente relacionado.");
                }

                Optional<Cliente> clienteExistente = clienteRepository.findByRuc(rucCliente);
                if (clienteExistente.isEmpty()) {
                    throw new IllegalArgumentException(
                            "Fila " + (i + 1) + ": no existe un cliente con RUC " + rucCliente + ".");
                }
                Cliente cliente = clienteExistente.get();


                // ==========================================
                // MOSTRAR DATOS LEÍDOS DEL EXCEL
                // ==========================================

                System.out.println(
                        "===== DATOS CRUDOS DEL EXCEL ====="
                );

                System.out.println(
                        "Columna A - RUC: "
                                + ruc
                );

                System.out.println(
                        "Columna B - Razón social: "
                                + razonSocial
                );

                System.out.println(
                        "Columna C - Dominio: "
                                + dominioAutorizado
                );

                System.out.println(
                        "Columna D - Correo: "
                                + correoAutorizado
                );

                System.out.println(
                        "Columna E - Estado: ["
                                + estadoTexto
                                + "]"
                );

                System.out.println(
                        "=================================="
                );


                // ==========================================
                // VALIDAR RUC
                // ==========================================

                if (ruc.isEmpty()) {

                    System.out.println(
                            "Fila "
                                    + i
                                    + " sin RUC. Se omite."
                    );

                    continue;
                }


                // ==========================================
                // VALIDAR RAZÓN SOCIAL
                // ==========================================

                if (razonSocial.isEmpty()) {

                    System.out.println(
                            "Fila "
                                    + i
                                    + " sin razón social. Se omite."
                    );

                    continue;
                }


                // ==========================================
                // CONVERTIR ESTADO
                // ==========================================

                boolean activo =
                        estadoTexto.equalsIgnoreCase("Activo")
                                || estadoTexto.equalsIgnoreCase("Sí")
                                || estadoTexto.equalsIgnoreCase("Si")
                                || estadoTexto.equalsIgnoreCase("true");


                System.out.println(
                        "Activo convertido a boolean: "
                                + activo
                );


                // ==========================================
                // BUSCAR DEUDOR POR RUC
                // ==========================================

                Optional<Deudor> deudorExistente =
                        repository.findByRuc(ruc);

                Deudor deudor;


                // ==========================================
                // ACTUALIZAR O CREAR
                // ==========================================

                if (deudorExistente.isPresent()) {

                    deudor =
                            deudorExistente.get();

                    System.out.println(
                            "Deudor existente. Se actualizará."
                    );

                } else {

                    deudor =
                            new Deudor();

                    deudor.setRuc(ruc);

                    System.out.println(
                            "Nuevo deudor. Se creará."
                    );
                }


                // ==========================================
                // ASIGNAR DATOS
                // ==========================================

                deudor.setRazonSocial(
                        razonSocial
                );

                deudor.setDominioAutorizado(
                        dominioAutorizado
                );

                deudor.setCorreoAutorizado(
                        correoAutorizado
                );

                deudor.setActivo(
                        tieneColumna(columnas, "activo", "estado")
                                ? activo
                                : true
                );


                // ==========================================
                // GUARDAR EN BASE DE DATOS
                // ==========================================

                Deudor deudorGuardado = repository.save(deudor);
                if (!clienteDeudorRepository.existsByCliente_IdAndDeudor_Id(
                        cliente.getId(), deudorGuardado.getId())) {
                    clienteDeudorRepository.save(ClienteDeudor.builder()
                            .cliente(cliente)
                            .deudor(deudorGuardado)
                            .build());
                }


                procesados++;
            }

        } finally {

            workbook.close();
        }


        // ==========================================
        // RESULTADO FINAL
        // ==========================================

        System.out.println(
                "Total de deudores procesados: "
                        + procesados
        );

        System.out.println(
                "===== FIN IMPORTACIÓN DE DEUDORES ====="
        );

        return procesados;
    }


    // ==========================================
    // OBTENER TEXTO DE UNA CELDA
    // ==========================================

    private String obtenerTexto(
            Cell celda,
            DataFormatter formatter) {

        if (celda == null) {
            return "";
        }

        return formatter
                .formatCellValue(celda)
                .trim();
    }

        private Map<String, Integer> construirMapaColumnas(Row encabezados, DataFormatter formatter) {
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

        private String obtenerTexto(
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

        private boolean tieneColumna(Map<String, Integer> columnas, String... nombres) {
                for (String nombre : nombres) {
                        if (columnas.containsKey(normalizar(nombre))) {
                                return true;
                        }
                }
                return false;
        }

        private String normalizar(String valor) {
                return Normalizer.normalize(valor == null ? "" : valor, Normalizer.Form.NFD)
                                .replaceAll("\\p{M}", "")
                                .replaceAll("[^a-zA-Z0-9]", "")
                                .toLowerCase(Locale.ROOT);
        }
}
