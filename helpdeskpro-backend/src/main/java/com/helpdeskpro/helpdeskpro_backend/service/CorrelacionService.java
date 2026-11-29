package com.helpdeskpro.helpdeskpro_backend.service;

import com.helpdeskpro.helpdeskpro_backend.dto.CoincidenciaCorrelacionResponse;
import com.helpdeskpro.helpdeskpro_backend.dto.CorrelacionResponse;
import com.helpdeskpro.helpdeskpro_backend.dto.DatosCorreoCorrelacion;
import com.helpdeskpro.helpdeskpro_backend.enums.ConfianzaCorrelacion;
import com.helpdeskpro.helpdeskpro_backend.enums.EstadoCorrelacion;
import com.helpdeskpro.helpdeskpro_backend.model.Cliente;
import com.helpdeskpro.helpdeskpro_backend.model.ClienteDeudor;
import com.helpdeskpro.helpdeskpro_backend.model.Coincidencia;
import com.helpdeskpro.helpdeskpro_backend.model.Correlacion;
import com.helpdeskpro.helpdeskpro_backend.model.Deudor;
import com.helpdeskpro.helpdeskpro_backend.model.Evento;
import com.helpdeskpro.helpdeskpro_backend.repository.ClienteRepository;
import com.helpdeskpro.helpdeskpro_backend.repository.ClienteDeudorRepository;
import com.helpdeskpro.helpdeskpro_backend.repository.CorrelacionRepository;
import com.helpdeskpro.helpdeskpro_backend.repository.DeudorRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.text.Normalizer;
import java.time.LocalDateTime;
import java.util.EnumSet;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
public class CorrelacionService {

    private static final Pattern MARCAS_DIACRITICAS = Pattern.compile("\\p{M}+");
    private static final Pattern PUNTOS_EN_ABREVIATURAS = Pattern.compile("(?<=\\p{L})\\.(?=\\p{L})");
    private static final Pattern SEPARADORES_TEXTO = Pattern.compile("[^\\p{L}\\p{N}]+");
    private static final Pattern DIGITOS_NO_ASCII = Pattern.compile("[^0-9]+");
        private static final Pattern RUC_PATTERN = Pattern.compile(
                "(?i)\\b(?:RUC\\s*[:#-]?\\s*)?((?:20|10|15|17)(?:[.\\s-]*\\d){9})\\b");
        private static final Pattern MONTO_MONEDA_PATTERN = Pattern.compile(
            "(?i)(PEN|S/|USD|US\\$|\\$|EUR|€)\\s*([0-9][0-9.,]*)");

    private final ClienteRepository clienteRepository;
    private final ClienteDeudorRepository clienteDeudorRepository;
    private final DeudorRepository deudorRepository;
    private final CorrelacionRepository correlacionRepository;

    public CorrelacionService(
            ClienteRepository clienteRepository,
            ClienteDeudorRepository clienteDeudorRepository,
            DeudorRepository deudorRepository,
            CorrelacionRepository correlacionRepository) {
        this.clienteRepository = clienteRepository;
        this.clienteDeudorRepository = clienteDeudorRepository;
        this.deudorRepository = deudorRepository;
        this.correlacionRepository = correlacionRepository;
    }

    @Transactional
    public CorrelacionResponse correlacionar(Evento evento) {
        Objects.requireNonNull(evento, "El evento es obligatorio");
        if (evento.getId() == null) {
            throw new IllegalArgumentException("El evento debe estar persistido antes de correlacionar.");
        }

        String texto = valor(evento.getAsunto()) + " " + valor(evento.getContenidoTexto());
        Matcher matcherRuc = RUC_PATTERN.matcher(texto);
        String rucDetectado = matcherRuc.find() ? matcherRuc.group(1) : null;
        DatosMontoMoneda montoMoneda = extraerMontoYMoneda(texto);

        DatosCorreoCorrelacion datos = new DatosCorreoCorrelacion(
                evento.getCorreoRemitente(),
                evento.getDominioRemitente(),
                evento.getAsunto(),
                evento.getContenidoTexto(),
                rucDetectado,
                null,
                montoMoneda.monto(),
                montoMoneda.moneda());

        return correlacionar(datos, evento);
    }

    @Transactional(readOnly = true)
    public Optional<CorrelacionResponse> consultarPorEvento(Long eventoId) {
        return correlacionRepository.findByEvento_Id(eventoId)
                .map(this::convertirRespuesta);
    }

    private CorrelacionResponse correlacionar(DatosCorreoCorrelacion datos, Evento evento) {
        Objects.requireNonNull(datos, "Los datos del correo son obligatorios");
        Optional<Correlacion> existente = correlacionRepository.findByEvento_Id(evento.getId());
        if (existente.isPresent()) {
            return convertirRespuesta(existente.get());
        }

        List<Cliente> clientes = clienteRepository.findAll();
        List<Deudor> deudores = deudorRepository.findAll();
        List<ClienteDeudor> relaciones = clienteDeudorRepository.findAll().stream()
            .filter(relacion -> relacion.getCliente().isActivo()
                && relacion.getDeudor().isActivo())
            .toList();
        Map<Cliente, EnumSet<Evidencia>> candidatos = new LinkedHashMap<>();
        Set<Deudor> deudoresMencionados = new LinkedHashSet<>();

        String correo = normalizarCorreo(datos.correoRemitente());
        String dominio = normalizarDominio(datos.dominioRemitente());
        if (dominio.isEmpty()) {
            dominio = extraerDominio(correo);
        }
        String ruc = normalizarRuc(datos.rucDetectado());
        String textoCorreo = normalizarTexto(
                valor(datos.asunto()) + " " + valor(datos.contenido()));
        String razonDetectada = normalizarTexto(datos.razonSocialDetectada());

        for (Cliente cliente : clientes) {
            if (!cliente.isActivo()) {
                continue;
            }
            if (coincide(correo, cliente.getCorreoAutorizado())) {
                agregarCandidato(candidatos, cliente, Evidencia.CORREO);
            }
            if (!ruc.isEmpty() && ruc.equals(normalizarRuc(cliente.getRuc()))) {
                agregarCandidato(candidatos, cliente, Evidencia.RUC);
            }
            if (coincideDominio(dominio, cliente.getDominioAutorizado())) {
                agregarCandidato(candidatos, cliente, Evidencia.DOMINIO);
            }
            if (nombreMencionado(cliente.getRazonSocial(), razonDetectada, textoCorreo)) {
                agregarCandidato(candidatos, cliente, Evidencia.RAZON_SOCIAL);
            }
        }

        for (Deudor deudor : deudores) {
            if (!deudor.isActivo()) {
                continue;
            }
            boolean coincideRuc = !ruc.isEmpty()
                    && ruc.equals(normalizarRuc(deudor.getRuc()));
            boolean coincideRazonSocial = nombreMencionado(
                    deudor.getRazonSocial(), razonDetectada, textoCorreo);

            if (!coincideRuc && !coincideRazonSocial) {
                continue;
            }

            deudoresMencionados.add(deudor);
            for (ClienteDeudor relacion : relaciones) {
                if (!Objects.equals(relacion.getDeudor().getId(), deudor.getId())) {
                    continue;
                }
                agregarCandidato(
                        candidatos,
                        relacion.getCliente(),
                        coincideRuc ? Evidencia.RUC_DEUDOR : Evidencia.DEUDOR);
            }
        }

        List<Cliente> candidatosFuertes = candidatos.entrySet().stream()
                .filter(entry -> entry.getValue().stream().anyMatch(Evidencia::esFuerte))
                .map(Map.Entry::getKey)
                .toList();

        EstadoCorrelacion estado = determinarEstado(candidatos, candidatosFuertes);
        Cliente clienteIdentificado = elegirCliente(candidatos, candidatosFuertes, estado);
        Deudor deudorIdentificado = elegirDeudor(
            deudoresMencionados,
            clienteIdentificado,
            relaciones);
        ConfianzaCorrelacion confianza = determinarConfianza(
                estado,
                clienteIdentificado == null ? null : candidatos.get(clienteIdentificado));

        Coincidencia coincidencia = construirCoincidencia(
                datos,
                correo,
                dominio,
                ruc,
                textoCorreo,
                razonDetectada,
                clienteIdentificado,
                deudorIdentificado,
                relaciones,
                estado);

        Correlacion correlacion = Correlacion.builder()
                .estado(estado)
                .cliente(clienteIdentificado)
                .deudor(deudorIdentificado)
            .evento(evento)
                .nivelConfianza(confianza)
                .coincidencia(coincidencia)
                .fecha(LocalDateTime.now())
                .build();

        Correlacion guardada = correlacionRepository.save(correlacion);
        return convertirRespuesta(guardada);
    }

    private DatosMontoMoneda extraerMontoYMoneda(String texto) {
        Matcher matcher = MONTO_MONEDA_PATTERN.matcher(texto);
        if (!matcher.find()) {
            return new DatosMontoMoneda(null, null);
        }

        String tokenMoneda = matcher.group(1).toUpperCase(Locale.ROOT);
        String moneda = switch (tokenMoneda) {
            case "S/", "PEN" -> "PEN";
            case "USD", "US$", "$" -> "USD";
            case "EUR", "€" -> "EUR";
            default -> tokenMoneda;
        };

        try {
            return new DatosMontoMoneda(normalizarMonto(matcher.group(2)), moneda);
        } catch (NumberFormatException exception) {
            return new DatosMontoMoneda(null, moneda);
        }
    }

    private java.math.BigDecimal normalizarMonto(String texto) {
        String valor = texto.replace(" ", "").trim();
        if (valor.contains(".") && valor.contains(",")) {
            char separadorDecimal = valor.lastIndexOf('.') > valor.lastIndexOf(',') ? '.' : ',';
            valor = valor.replace(separadorDecimal == '.' ? "," : ".", "");
            if (separadorDecimal == ',') {
                valor = valor.replace(',', '.');
            }
        } else if (valor.contains(",") || valor.contains(".")) {
            char separador = valor.contains(",") ? ',' : '.';
            int ultimo = valor.lastIndexOf(separador);
            int decimales = valor.length() - ultimo - 1;
            if (decimales == 1 || decimales == 2) {
                valor = valor.substring(0, ultimo).replace(".", "").replace(",", "")
                        + "." + valor.substring(ultimo + 1);
            } else {
                valor = valor.replace(".", "").replace(",", "");
            }
        }
        return new java.math.BigDecimal(valor);
    }

    private Coincidencia construirCoincidencia(
            DatosCorreoCorrelacion datos,
            String correo,
            String dominio,
            String ruc,
            String textoCorreo,
            String razonDetectada,
            Cliente cliente,
            Deudor deudor,
            List<ClienteDeudor> relaciones,
            EstadoCorrelacion estado) {
        Boolean correoCoincide = cliente == null || correo.isEmpty()
                || estaVacio(cliente.getCorreoAutorizado())
                ? null
                : coincide(correo, cliente.getCorreoAutorizado());
        Boolean dominioCoincide = cliente == null || dominio.isEmpty()
                || estaVacio(cliente.getDominioAutorizado())
                ? null
                : coincideDominio(dominio, cliente.getDominioAutorizado());
        Boolean rucCoincide = evaluarRuc(ruc, cliente, deudor, relaciones);
        Boolean razonCoincide = evaluarRazonSocial(
                razonDetectada, textoCorreo, cliente, deudor);
        Boolean clienteDeudorCoincide = cliente == null || deudor == null
            ? null
            : estaRelacionado(cliente, deudor, relaciones);
        Boolean montoCoincide = cliente == null
                || datos.montoDetectado() == null
                || cliente.getMontoMaximo() == null
                ? null
                : datos.montoDetectado().compareTo(cliente.getMontoMaximo()) <= 0;
        Boolean monedaCoincide = cliente == null
                || estaVacio(datos.monedaDetectada())
                || cliente.getMoneda() == null
                || estaVacio(cliente.getMoneda().getNombre())
                ? null
                : normalizarCodigo(datos.monedaDetectada())
                        .equals(normalizarCodigo(cliente.getMoneda().getNombre()));
        Boolean clienteActivo = cliente == null ? null : cliente.isActivo();
        Boolean clienteUnico = switch (estado) {
            case CORRELACIONADO, PARCIAL -> true;
            case AMBIGUO -> false;
            case SIN_CORRELACION -> null;
        };

        return Coincidencia.builder()
                .correo(correoCoincide)
                .dominio(dominioCoincide)
                .ruc(rucCoincide)
                .razonSocial(razonCoincide)
                .clienteDeudor(clienteDeudorCoincide)
                .monto(montoCoincide)
                .moneda(monedaCoincide)
                .clienteActivo(clienteActivo)
                .clienteUnico(clienteUnico)
                .build();
    }

        private Boolean evaluarRuc(
            String ruc,
            Cliente cliente,
            Deudor deudor,
            List<ClienteDeudor> relaciones) {
        if (ruc.isEmpty()) {
            return null;
        }
        if (cliente != null) {
            boolean clienteCoincide = ruc.equals(normalizarRuc(cliente.getRuc()));
            boolean deudorCoincide = deudor != null
                    && ruc.equals(normalizarRuc(deudor.getRuc()))
                    && estaRelacionado(cliente, deudor, relaciones);
            return clienteCoincide || deudorCoincide;
        }
        return deudor != null && ruc.equals(normalizarRuc(deudor.getRuc()))
                ? true
                : null;
    }

    private Boolean evaluarRazonSocial(
            String razonDetectada,
            String textoCorreo,
            Cliente cliente,
            Deudor deudor) {
        if (razonDetectada.isEmpty() && textoCorreo.isEmpty()) {
            return null;
        }
        boolean hayNombreConocidoEnCorreo = cliente != null
                && contieneFrase(textoCorreo, cliente.getRazonSocial())
                || deudor != null && contieneFrase(textoCorreo, deudor.getRazonSocial());
        boolean hayNombreDetectado = !razonDetectada.isEmpty();
        if (!hayNombreDetectado && !hayNombreConocidoEnCorreo) {
            return null;
        }
        if (cliente == null && deudor == null) {
            return null;
        }
        return cliente != null && coincideNombre(cliente.getRazonSocial(), razonDetectada, textoCorreo)
                || deudor != null && coincideNombre(deudor.getRazonSocial(), razonDetectada, textoCorreo);
    }

    private boolean coincideNombre(String nombre, String razonDetectada, String textoCorreo) {
        String nombreNormalizado = normalizarTexto(nombre);
        return !nombreNormalizado.isEmpty()
                && (nombreNormalizado.equals(razonDetectada)
                        || contieneFrase(textoCorreo, nombre));
    }

    private EstadoCorrelacion determinarEstado(
            Map<Cliente, EnumSet<Evidencia>> candidatos,
            List<Cliente> candidatosFuertes) {
        if (candidatosFuertes.size() > 1 || candidatosFuertes.isEmpty() && candidatos.size() > 1) {
            return EstadoCorrelacion.AMBIGUO;
        }
        if (candidatosFuertes.size() == 1) {
            return EstadoCorrelacion.CORRELACIONADO;
        }
        if (candidatos.size() == 1) {
            return EstadoCorrelacion.PARCIAL;
        }
        return EstadoCorrelacion.SIN_CORRELACION;
    }

    private Cliente elegirCliente(
            Map<Cliente, EnumSet<Evidencia>> candidatos,
            List<Cliente> candidatosFuertes,
            EstadoCorrelacion estado) {
        if (estado == EstadoCorrelacion.AMBIGUO || estado == EstadoCorrelacion.SIN_CORRELACION) {
            return null;
        }
        return candidatosFuertes.isEmpty()
                ? candidatos.keySet().iterator().next()
                : candidatosFuertes.get(0);
    }

        private Deudor elegirDeudor(
            Set<Deudor> deudores,
            Cliente cliente,
            List<ClienteDeudor> relaciones) {
        List<Deudor> candidatos = deudores.stream()
                .filter(deudor -> cliente == null
                || estaRelacionado(cliente, deudor, relaciones))
                .toList();
        return candidatos.size() == 1 ? candidatos.get(0) : null;
    }

        private boolean estaRelacionado(
            Cliente cliente,
            Deudor deudor,
            List<ClienteDeudor> relaciones) {
        return relaciones.stream().anyMatch(relacion ->
            Objects.equals(cliente.getId(), relacion.getCliente().getId())
                && Objects.equals(deudor.getId(), relacion.getDeudor().getId()));
        }

    private ConfianzaCorrelacion determinarConfianza(
            EstadoCorrelacion estado,
            EnumSet<Evidencia> evidencias) {
        if (estado == EstadoCorrelacion.AMBIGUO || estado == EstadoCorrelacion.SIN_CORRELACION) {
            return ConfianzaCorrelacion.NO_DETERMINADA;
        }
        if (evidencias.stream().anyMatch(Evidencia::esFuerte)) {
            return ConfianzaCorrelacion.ALTA;
        }
        return evidencias.size() > 1
                ? ConfianzaCorrelacion.MEDIA
                : ConfianzaCorrelacion.BAJA;
    }

    private void agregarCandidato(
            Map<Cliente, EnumSet<Evidencia>> candidatos,
            Cliente cliente,
            Evidencia evidencia) {
        candidatos.computeIfAbsent(cliente, ignored -> EnumSet.noneOf(Evidencia.class))
                .add(evidencia);
    }

    private boolean nombreMencionado(String nombre, String razonDetectada, String textoCorreo) {
        String nombreNormalizado = normalizarTexto(nombre);
        return !nombreNormalizado.isEmpty()
                && (nombreNormalizado.equals(razonDetectada)
                        || contieneFraseNormalizada(textoCorreo, nombreNormalizado));
    }

    private boolean contieneFrase(String textoNormalizado, String frase) {
        return contieneFraseNormalizada(textoNormalizado, normalizarTexto(frase));
    }

    private boolean contieneFraseNormalizada(String textoNormalizado, String fraseNormalizada) {
        return !fraseNormalizada.isEmpty()
                && (" " + textoNormalizado + " ").contains(" " + fraseNormalizada + " ");
    }

    private boolean coincide(String recibido, String esperado) {
        return recibido != null
                && !recibido.isBlank()
                && esperado != null
                && !esperado.isBlank()
                && recibido.trim().equalsIgnoreCase(esperado.trim());
    }

    private boolean coincideDominio(String recibido, String esperado) {
        String dominioRecibido = normalizarDominio(recibido);
        String dominioEsperado = normalizarDominio(esperado);
        return !dominioRecibido.isEmpty()
                && !dominioEsperado.isEmpty()
                && dominioRecibido.equals(dominioEsperado);
    }

    private String normalizarCorreo(String correo) {
        return correo == null ? "" : correo.trim().toLowerCase(Locale.ROOT);
    }

    private String normalizarDominio(String dominio) {
        if (dominio == null) {
            return "";
        }
        String normalizado = dominio.trim().toLowerCase(Locale.ROOT);
        while (normalizado.endsWith(".")) {
            normalizado = normalizado.substring(0, normalizado.length() - 1);
        }
        return normalizado;
    }

    private String extraerDominio(String correo) {
        int separador = correo.lastIndexOf('@');
        return separador < 0 ? "" : normalizarDominio(correo.substring(separador + 1));
    }

    private String normalizarRuc(String ruc) {
        return ruc == null ? "" : DIGITOS_NO_ASCII.matcher(ruc).replaceAll("");
    }

    private String normalizarTexto(String texto) {
        if (texto == null || texto.isBlank()) {
            return "";
        }
        String sinAcentos = Normalizer.normalize(texto, Normalizer.Form.NFD);
        String sinMarcas = MARCAS_DIACRITICAS.matcher(sinAcentos).replaceAll("");
        String sinPuntosDeAbreviatura = PUNTOS_EN_ABREVIATURAS.matcher(sinMarcas).replaceAll("");
        return SEPARADORES_TEXTO.matcher(sinPuntosDeAbreviatura.toLowerCase(Locale.ROOT))
                .replaceAll(" ")
                .trim()
                .replaceAll("\\s+", " ");
    }

    private String normalizarCodigo(String codigo) {
        return codigo == null ? "" : codigo.trim().toUpperCase(Locale.ROOT);
    }

    private boolean estaVacio(String valor) {
        return valor == null || valor.isBlank();
    }

    private String valor(String texto) {
        return texto == null ? "" : texto;
    }

    private CorrelacionResponse convertirRespuesta(Correlacion correlacion) {
        Cliente cliente = correlacion.getCliente();
        Deudor deudor = correlacion.getDeudor();
        Coincidencia coincidencia = correlacion.getCoincidencia();

        return new CorrelacionResponse(
                correlacion.getId(),
                correlacion.getEstado(),
                correlacion.getNivelConfianza(),
                cliente == null ? null : cliente.getId(),
                cliente == null ? null : cliente.getRazonSocial(),
                deudor == null ? null : deudor.getId(),
                deudor == null ? null : deudor.getRazonSocial(),
                new CoincidenciaCorrelacionResponse(
                        coincidencia.getDominio(),
                        coincidencia.getCorreo(),
                        coincidencia.getRuc(),
                        coincidencia.getRazonSocial(),
                        coincidencia.getClienteDeudor(),
                        coincidencia.getMonto(),
                        coincidencia.getMoneda(),
                        coincidencia.getClienteActivo(),
                        coincidencia.getClienteUnico()),
                correlacion.getFecha());
    }

    private enum Evidencia {
        CORREO,
        RUC,
        RUC_DEUDOR,
        DOMINIO,
        RAZON_SOCIAL,
        DEUDOR;

        private boolean esFuerte() {
            return this == CORREO || this == RUC || this == RUC_DEUDOR;
        }
    }

    private record DatosMontoMoneda(java.math.BigDecimal monto, String moneda) {
    }
}