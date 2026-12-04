package com.helpdeskpro.helpdeskpro_backend.evaluacion;

import com.helpdeskpro.helpdeskpro_backend.configuracion.UsuarioCritico;
import com.helpdeskpro.helpdeskpro_backend.configuracion.UsuarioCriticoRepository;
import com.helpdeskpro.helpdeskpro_backend.contexto.Cliente;
import com.helpdeskpro.helpdeskpro_backend.contexto.ClienteRepository;
import com.helpdeskpro.helpdeskpro_backend.contexto.Deudor;
import com.helpdeskpro.helpdeskpro_backend.contexto.DeudorRepository;
import com.helpdeskpro.helpdeskpro_backend.evento.Archivo;
import com.helpdeskpro.helpdeskpro_backend.evento.Enlace;
import com.helpdeskpro.helpdeskpro_backend.evento.Evento;
import com.helpdeskpro.helpdeskpro_backend.riesgo.EvaluadorRiesgoService;

import static org.junit.jupiter.api.Assumptions.assumeTrue;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;

import org.apache.poi.ss.usermodel.DataFormatter;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

/**
 * Evaluación del detector (qa/EVALUACION_DETECTOR.md, criterio HU08-CA-16, caso HU08-CP-U-13).
 *
 * Compara el evaluador de riesgo con el contexto de Inti Capital contra el mismo evaluador
 * sin contexto (línea base genérica), sobre los correos etiquetados de
 * qa/datos/detector/correos_etiquetados.csv. Alerta = Risk Score >= 50 (Alto o Crítico, RSK-04).
 *
 * Es una medición, no una prueba de regresión: está fuera de los paquetes hu* y el CI no la corre.
 * Se ejecuta desde helpdeskpro-backend con:
 *   ./mvnw test -Dtest=EvaluacionDetectorTest
 * No usa base de datos ni Gmail: el contexto se carga en memoria desde los Excel de qa/datos/.
 */
class EvaluacionDetectorTest {

    private static final Path DATOS = Path.of("..", "qa", "datos");
    private static final int UMBRAL_ALERTA = 50;

    record Correo(String id, String grupo, String etiqueta, Evento evento) {}

    record Resultado(Correo correo, int puntaje, boolean alerta, double ms) {}

    @Test
    void evaluarDetectorContraLineaBase() throws IOException {
        Path archivo = Path.of(System.getProperty("correos",
                DATOS.resolve("detector").resolve("correos_etiquetados.csv").toString()));
        List<Correo> correos = leerCorreos(archivo);

        long sinEtiqueta = correos.stream().filter(c -> c.etiqueta().isBlank()).count();
        assumeTrue(sinEtiqueta == 0, sinEtiqueta + " correos sin etiqueta final: "
                + "QA debe llenar la columna etiqueta (amenaza o legitimo) antes de correr la evaluación");

        EvaluadorRiesgoService factSafe = evaluadorConContexto();
        EvaluadorRiesgoService lineaBase = evaluadorSinContexto();

        // Calentamiento: la primera llamada carga clases y expresiones regulares.
        factSafe.evaluarRiesgo(correos.get(0).evento());
        lineaBase.evaluarRiesgo(correos.get(0).evento());

        List<Resultado> conContexto = evaluar(factSafe, correos);
        List<Resultado> sinContexto = evaluar(lineaBase, correos);

        StringBuilder informe = new StringBuilder();
        informe.append("# Resultado de la evaluación del detector\n\n")
                .append("Correos: ").append(correos.size())
                .append(" · Alerta: Risk Score ≥ ").append(UMBRAL_ALERTA).append("\n\n");
        Metricas m1 = reportar("FactSafe (con contexto Inti Capital)", conContexto, informe);
        Metricas m2 = reportar("Línea base (sin contexto)", sinContexto, informe);

        boolean cumple = m1.tfp() <= m2.tfp() && m1.sensibilidad() > m2.sensibilidad();
        informe.append("## Criterio HU08-CA-16\n\n")
                .append("FactSafe ").append(cumple ? "**cumple**" : "**no cumple**")
                .append(".\n\n")
                .append("| Condición | FactSafe | Línea base | ¿Se cumple? |\n|---|---:|---:|---|\n")
                .append("| Tasa de falsos positivos no mayor | ").append(pct(m1.tfp())).append(" | ")
                .append(pct(m2.tfp())).append(" | ").append(m1.tfp() <= m2.tfp() ? "Sí" : "No").append(" |\n")
                .append("| Sensibilidad mayor | ").append(pct(m1.sensibilidad())).append(" | ")
                .append(pct(m2.sensibilidad())).append(" | ")
                .append(m1.sensibilidad() > m2.sensibilidad() ? "Sí" : "No").append(" |\n\n")
                .append("El tiempo se mide sin base de datos (contexto en memoria): solo cubre el cálculo ")
                .append("del puntaje. El tiempo de punta a punta es el caso HU08-CP-A-12.\n");

        System.out.println(informe);
        Path salida = Path.of("target", "evaluacion-detector.md");
        Files.createDirectories(salida.getParent());
        Files.writeString(salida, informe, StandardCharsets.UTF_8);
        System.out.println("Informe guardado en helpdeskpro-backend/" + salida);
    }

    // ---------------------------------------------------------------------
    // Evaluación y métricas
    // ---------------------------------------------------------------------

    record Metricas(int vp, int fp, int fn, int vn) {
        double precision() { return vp + fp == 0 ? 0 : (double) vp / (vp + fp); }
        double sensibilidad() { return vp + fn == 0 ? 0 : (double) vp / (vp + fn); }
        double tfp() { return fp + vn == 0 ? 0 : (double) fp / (fp + vn); }
    }

    private static List<Resultado> evaluar(EvaluadorRiesgoService evaluador, List<Correo> correos) {
        List<Resultado> resultados = new ArrayList<>();
        for (Correo correo : correos) {
            long inicio = System.nanoTime();
            int puntaje = evaluador.evaluarRiesgo(correo.evento());
            double ms = (System.nanoTime() - inicio) / 1_000_000.0;
            resultados.add(new Resultado(correo, puntaje, puntaje >= UMBRAL_ALERTA, ms));
        }
        return resultados;
    }

    private static Metricas reportar(String titulo, List<Resultado> resultados, StringBuilder out) {
        int vp = 0, fp = 0, fn = 0, vn = 0;
        List<String> errores = new ArrayList<>();
        double total = 0, maximo = 0;
        for (Resultado r : resultados) {
            boolean amenaza = r.correo().etiqueta().equals("amenaza");
            if (amenaza && r.alerta()) vp++;
            else if (!amenaza && r.alerta()) { fp++; errores.add(error("FP", r)); }
            else if (amenaza) { fn++; errores.add(error("FN", r)); }
            else vn++;
            total += r.ms();
            maximo = Math.max(maximo, r.ms());
        }
        Metricas m = new Metricas(vp, fp, fn, vn);
        out.append("## ").append(titulo).append("\n\n")
                .append("| | Etiqueta: amenaza | Etiqueta: legítimo |\n|---|---:|---:|\n")
                .append("| **Alerta** | VP = ").append(vp).append(" | FP = ").append(fp).append(" |\n")
                .append("| **No alerta** | FN = ").append(fn).append(" | VN = ").append(vn).append(" |\n\n")
                .append("| Métrica | Valor |\n|---|---:|\n")
                .append("| Precisión | ").append(pct(m.precision())).append(" |\n")
                .append("| Sensibilidad | ").append(pct(m.sensibilidad())).append(" |\n")
                .append("| Tasa de falsos positivos | ").append(pct(m.tfp())).append(" |\n")
                .append(String.format(Locale.ROOT, "| Tiempo promedio / máximo | %.3f ms / %.3f ms |%n%n",
                        total / resultados.size(), maximo));
        if (!errores.isEmpty()) {
            out.append("| Error | Correo | Grupo | Puntaje |\n|---|---|---|---:|\n");
            errores.forEach(out::append);
            out.append("\n");
        }
        return m;
    }

    private static String error(String tipo, Resultado r) {
        return "| " + tipo + " | " + r.correo().id() + " | " + r.correo().grupo() + " | " + r.puntaje() + " |\n";
    }

    private static String pct(double valor) {
        return String.format(Locale.ROOT, "%.1f %%", valor * 100);
    }

    // ---------------------------------------------------------------------
    // Evaluadores: con el contexto de Inti Capital y sin contexto
    // ---------------------------------------------------------------------

    private static EvaluadorRiesgoService evaluadorConContexto() throws IOException {
        Map<String, Cliente> clientesPorCorreo = new HashMap<>();
        Map<String, Cliente> clientesPorDominio = new HashMap<>();
        for (Map<String, String> fila : leerExcel("clientes_inticapital.xlsx")) {
            Cliente cliente = new Cliente();
            clientesPorCorreo.putIfAbsent(fila.get("Correo autorizado").toLowerCase(Locale.ROOT), cliente);
            clientesPorDominio.putIfAbsent(fila.get("Dominio autorizado").toLowerCase(Locale.ROOT), cliente);
        }
        Map<String, Deudor> deudoresPorCorreo = new HashMap<>();
        Map<String, Deudor> deudoresPorDominio = new HashMap<>();
        for (Map<String, String> fila : leerExcel("deudores_inticapital.xlsx")) {
            Deudor deudor = new Deudor();
            deudoresPorCorreo.putIfAbsent(fila.get("Correo autorizado").toLowerCase(Locale.ROOT), deudor);
            deudoresPorDominio.putIfAbsent(fila.get("Dominio autorizado").toLowerCase(Locale.ROOT), deudor);
        }
        Map<String, UsuarioCritico> criticos = new HashMap<>();
        for (Map<String, String> fila : leerExcel("usuarios_criticos_inticapital.xlsx")) {
            criticos.put(fila.get("correo").toLowerCase(Locale.ROOT), new UsuarioCritico());
        }

        ClienteRepository clientes = mock(ClienteRepository.class);
        when(clientes.findByCorreoAutorizadoIgnoreCase(anyString()))
                .thenAnswer(i -> buscar(clientesPorCorreo, i.getArgument(0)));
        when(clientes.findByDominioAutorizadoIgnoreCase(anyString()))
                .thenAnswer(i -> buscar(clientesPorDominio, i.getArgument(0)));

        DeudorRepository deudores = mock(DeudorRepository.class);
        when(deudores.findByCorreoAutorizadoIgnoreCase(anyString()))
                .thenAnswer(i -> buscar(deudoresPorCorreo, i.getArgument(0)));
        when(deudores.findByDominioAutorizadoIgnoreCase(anyString()))
                .thenAnswer(i -> buscar(deudoresPorDominio, i.getArgument(0)));

        UsuarioCriticoRepository usuarios = mock(UsuarioCriticoRepository.class);
        when(usuarios.findByCorreoIgnoreCase(anyString()))
                .thenAnswer(i -> buscar(criticos, i.getArgument(0)));

        return evaluador(clientes, deudores, usuarios);
    }

    /** Sin clientes, deudores ni usuarios críticos: los repositorios simulados no encuentran nada. */
    private static EvaluadorRiesgoService evaluadorSinContexto() {
        return evaluador(mock(ClienteRepository.class), mock(DeudorRepository.class),
                mock(UsuarioCriticoRepository.class));
    }

    private static <T> Optional<T> buscar(Map<String, T> mapa, String clave) {
        return Optional.ofNullable(mapa.get(clave.toLowerCase(Locale.ROOT)));
    }

    private static EvaluadorRiesgoService evaluador(ClienteRepository clientes, DeudorRepository deudores,
            UsuarioCriticoRepository usuarios) {
        EvaluadorRiesgoService evaluador = new EvaluadorRiesgoService();
        ReflectionTestUtils.setField(evaluador, "clienteRepository", clientes);
        ReflectionTestUtils.setField(evaluador, "deudorRepository", deudores);
        ReflectionTestUtils.setField(evaluador, "usuarioCriticoRepository", usuarios);
        return evaluador;
    }

    // ---------------------------------------------------------------------
    // Lectura de datos
    // ---------------------------------------------------------------------

    private static List<Map<String, String>> leerExcel(String nombre) throws IOException {
        List<Map<String, String>> filas = new ArrayList<>();
        DataFormatter formato = new DataFormatter();
        try (InputStream in = Files.newInputStream(DATOS.resolve(nombre));
             XSSFWorkbook libro = new XSSFWorkbook(in)) {
            Sheet hoja = libro.getSheetAt(0);
            Row cabecera = hoja.getRow(0);
            for (int i = 1; i <= hoja.getLastRowNum(); i++) {
                Row row = hoja.getRow(i);
                if (row == null) continue;
                Map<String, String> fila = new HashMap<>();
                for (int c = 0; c < cabecera.getLastCellNum(); c++) {
                    fila.put(formato.formatCellValue(cabecera.getCell(c)).trim(),
                            formato.formatCellValue(row.getCell(c)).trim());
                }
                filas.add(fila);
            }
        }
        return filas;
    }

    private static List<Correo> leerCorreos(Path archivo) throws IOException {
        List<List<String>> filas = leerCsv(Files.readString(archivo, StandardCharsets.UTF_8));
        List<String> cabecera = filas.get(0);
        List<Correo> correos = new ArrayList<>();
        for (List<String> fila : filas.subList(1, filas.size())) {
            if (fila.size() < cabecera.size()) continue;
            Map<String, String> c = new HashMap<>();
            for (int i = 0; i < cabecera.size(); i++) c.put(cabecera.get(i).replace("﻿", ""), fila.get(i));

            Evento evento = new Evento();
            evento.setCorreoRemitente(c.get("remitente"));
            evento.setDestinatario(c.get("destinatario"));
            evento.setAsunto(c.get("asunto"));
            evento.setContenidoTexto(c.get("contenido"));
            for (String url : partes(c.get("enlaces"))) {
                Enlace enlace = new Enlace();
                enlace.setUrl(url);
                evento.getEnlaces().add(enlace);
            }
            for (String nombre : partes(c.get("adjuntos"))) {
                Archivo adjunto = new Archivo();
                adjunto.setNombre(nombre);
                adjunto.setExtension(nombre.substring(nombre.lastIndexOf('.') + 1));
                evento.getArchivos().add(adjunto);
            }
            correos.add(new Correo(c.get("id"), c.get("grupo"),
                    c.get("etiqueta").trim().toLowerCase(Locale.ROOT), evento));
        }
        return correos;
    }

    private static List<String> partes(String valor) {
        return valor == null || valor.isBlank() ? List.of() : List.of(valor.trim().split("\\s+"));
    }

    /** CSV con comillas y saltos de línea dentro de los campos. */
    private static List<List<String>> leerCsv(String texto) {
        List<List<String>> filas = new ArrayList<>();
        List<String> fila = new ArrayList<>();
        StringBuilder campo = new StringBuilder();
        boolean comillas = false;
        for (int i = 0; i < texto.length(); i++) {
            char ch = texto.charAt(i);
            if (comillas) {
                if (ch == '"' && i + 1 < texto.length() && texto.charAt(i + 1) == '"') { campo.append('"'); i++; }
                else if (ch == '"') comillas = false;
                else campo.append(ch);
            } else if (ch == '"') comillas = true;
            else if (ch == ',') { fila.add(campo.toString()); campo.setLength(0); }
            else if (ch == '\n' || ch == '\r') {
                if (ch == '\r' && i + 1 < texto.length() && texto.charAt(i + 1) == '\n') i++;
                fila.add(campo.toString()); campo.setLength(0);
                filas.add(fila); fila = new ArrayList<>();
            } else campo.append(ch);
        }
        if (campo.length() > 0 || !fila.isEmpty()) { fila.add(campo.toString()); filas.add(fila); }
        return filas;
    }
}
