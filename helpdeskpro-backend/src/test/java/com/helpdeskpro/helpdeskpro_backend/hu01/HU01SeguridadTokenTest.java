package com.helpdeskpro.helpdeskpro_backend.hu01;

import com.helpdeskpro.helpdeskpro_backend.config.SecurityConfig;

import static java.nio.charset.StandardCharsets.UTF_8;
import static org.junit.jupiter.api.Assertions.assertAll;
import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import java.util.Base64;
import org.springframework.http.HttpMethod;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.web.cors.CorsConfiguration;

import java.net.InetSocketAddress;
import java.util.Date;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.test.util.ReflectionTestUtils;

import com.nimbusds.jose.JOSEException;
import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.JWSHeader;
import com.nimbusds.jose.crypto.RSASSASigner;
import com.nimbusds.jose.jwk.JWKSet;
import com.nimbusds.jose.jwk.RSAKey;
import com.nimbusds.jose.jwk.gen.RSAKeyGenerator;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.PlainJWT;
import com.nimbusds.jwt.SignedJWT;
import com.sun.net.httpserver.HttpServer;

/**
 * Pruebas unitarias de QA para HU01: validación del token y lectura de roles en SecurityConfig.
 * No usan Cognito: generan sus propias llaves y publican su propio JWKS en un puerto local.
 */
class HU01SeguridadTokenTest {

    private static final String EMISOR = "https://qa.invalid/pool";
    private static final String CLIENTE = "qa-cliente";
    private static final long UNA_HORA = 3_600_000L;

    private static RSAKey llave;
    private static RSAKey otraLlave;
    private static HttpServer jwks;
    private static String jwksUri;

    @BeforeAll
    static void publicarJwks() throws Exception {
        llave = new RSAKeyGenerator(2048).keyID("qa").generate();
        otraLlave = new RSAKeyGenerator(2048).keyID("qa").generate();
        byte[] cuerpo = new JWKSet(llave.toPublicJWK()).toString().getBytes(UTF_8);

        jwks = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        jwks.createContext("/jwks", intercambio -> {
            intercambio.getResponseHeaders().add("Content-Type", "application/json");
            intercambio.sendResponseHeaders(200, cuerpo.length);
            intercambio.getResponseBody().write(cuerpo);
            intercambio.close();
        });
        jwks.start();
        jwksUri = "http://127.0.0.1:" + jwks.getAddress().getPort() + "/jwks";
    }

    @AfterAll
    static void detenerJwks() {
        jwks.stop(0);
    }

    private static SecurityConfig configuracion() {
        SecurityConfig config = new SecurityConfig();
        ReflectionTestUtils.setField(config, "jwkSetUri", jwksUri);
        ReflectionTestUtils.setField(config, "issuerUri", EMISOR);
        ReflectionTestUtils.setField(config, "clientId", CLIENTE);
        return config;
    }

    private static JWTClaimsSet.Builder accessTokenValido() {
        Date ahora = new Date();
        return new JWTClaimsSet.Builder()
                .issuer(EMISOR)
                .subject("qa-hu01")
                .issueTime(ahora)
                .expirationTime(new Date(ahora.getTime() + UNA_HORA))
                .claim("token_use", "access")
                .claim("client_id", CLIENTE);
    }

    private static String firmar(JWTClaimsSet claims, RSAKey conLlave) throws JOSEException {
        SignedJWT jwt = new SignedJWT(new JWSHeader.Builder(JWSAlgorithm.RS256).keyID("qa").build(), claims);
        jwt.sign(new RSASSASigner(conLlave));
        return jwt.serialize();
    }

    @Test
    @DisplayName("HU01-CP-U-19 Aceptar solo access tokens vigentes, firmados y del cliente de la aplicación")
    void HU01_CP_U_19_aceptar_solo_access_tokens_validos() throws Exception {
        JwtDecoder decoder = configuracion().jwtDecoder();
        Date ahora = new Date();

        String valido = firmar(accessTokenValido().build(), llave);
        String idToken = firmar(accessTokenValido().claim("token_use", "id").build(), llave);
        String otroCliente = firmar(accessTokenValido().claim("client_id", "otro-cliente").build(), llave);
        String otroEmisor = firmar(accessTokenValido().issuer("https://otro.invalid/pool").build(), llave);
        String vencido = firmar(accessTokenValido()
                .issueTime(new Date(ahora.getTime() - 3 * UNA_HORA))
                .expirationTime(new Date(ahora.getTime() - 2 * UNA_HORA)).build(), llave);
        String firmaAjena = firmar(accessTokenValido().build(), otraLlave);
        String sinFirma = new PlainJWT(accessTokenValido().build()).serialize();

        assertAll(
                () -> assertDoesNotThrow(() -> decoder.decode(valido), "un access token válido debe aceptarse"),
                () -> assertThrows(JwtException.class, () -> decoder.decode(idToken), "un ID token debe rechazarse"),
                () -> assertThrows(JwtException.class, () -> decoder.decode(otroCliente), "un token de otro cliente debe rechazarse"),
                () -> assertThrows(JwtException.class, () -> decoder.decode(otroEmisor), "un token de otro emisor debe rechazarse"),
                () -> assertThrows(JwtException.class, () -> decoder.decode(vencido), "un token vencido debe rechazarse"),
                () -> assertThrows(JwtException.class, () -> decoder.decode(firmaAjena), "un token firmado con otra llave debe rechazarse"),
                () -> assertThrows(JwtException.class, () -> decoder.decode(sinFirma), "un token sin firma debe rechazarse"));
    }

    private static Set<String> roles(JwtAuthenticationConverter conversor, List<String> grupos) {
        Jwt.Builder jwt = Jwt.withTokenValue("qa").header("alg", "RS256").subject("qa-hu01");
        if (grupos != null) {
            jwt.claim("cognito:groups", grupos);
        }
        // Spring Security agrega también autoridades que no son roles (por ejemplo FACTOR_BEARER):
        // aquí solo interesan los roles.
        return conversor.convert(jwt.build()).getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .filter(autoridad -> autoridad.startsWith("ROLE_"))
                .collect(Collectors.toSet());
    }

    @Test
    @DisplayName("HU01-CP-U-20 Reconocer el grupo de administrador de Cognito como rol del backend")
    void HU01_CP_U_20_reconocer_grupo_administrador() {
        JwtAuthenticationConverter conversor = configuracion().jwtAuthenticationConverter();

        assertAll(
                () -> assertEquals(Set.of("ROLE_ADMINISTRADOR"), roles(conversor, List.of("Administrador")),
                        "el grupo Administrador, como existe en Cognito, debe dar el rol de administrador"),
                () -> assertEquals(Set.of("ROLE_ADMINISTRADOR"), roles(conversor, List.of("ADMINISTRADOR")),
                        "el grupo ADMINISTRADOR también debe dar el rol de administrador"),
                () -> assertEquals(Set.of("ROLE_USUARIO"), roles(conversor, List.of("Usuario")),
                        "el grupo Usuario no debe dar el rol de administrador"),
                () -> assertEquals(Set.of(), roles(conversor, null),
                        "un token sin grupos no debe tener ningún rol"));
    }

    // ---------------------------------------------------------------------
    // Ataques al token y al navegador
    // ---------------------------------------------------------------------

    @Test
    @DisplayName("HU01-CP-U-21 Un token editado a mano para hacerse administrador se rechaza")
    void HU01_CP_U_21_token_manipulado_se_rechaza() throws Exception {
        JwtDecoder decoder = configuracion().jwtDecoder();

        // Dado: un usuario normal toma SU token válido y le agrega el grupo Administrador.
        // Un JWT son tres partes en Base64: encabezado.contenido.firma. El contenido se puede
        // editar con cualquier herramienta… pero la firma ya no corresponde.
        String legitimo = firmar(accessTokenValido().claim("cognito:groups", List.of("Usuario")).build(), llave);
        String[] partes = legitimo.split("\\.");
        String contenidoEditado = Base64.getUrlEncoder().withoutPadding().encodeToString(
                accessTokenValido().claim("cognito:groups", List.of("Administrador")).build().toString().getBytes(UTF_8));
        String manipulado = partes[0] + "." + contenidoEditado + "." + partes[2];

        assertAll(
                () -> assertDoesNotThrow(() -> decoder.decode(legitimo), "el token original es válido"),
                () -> assertThrows(JwtException.class, () -> decoder.decode(manipulado),
                        "al cambiar el contenido la firma deja de coincidir: se rechaza"));
    }

    @Test
    @DisplayName("HU01-CP-U-22 Un token que todavía no entra en vigencia (nbf en el futuro) se rechaza")
    void HU01_CP_U_22_token_aun_no_vigente_se_rechaza() throws Exception {
        Date enUnaHora = new Date(System.currentTimeMillis() + UNA_HORA);
        String futuro = firmar(accessTokenValido()
                .notBeforeTime(enUnaHora)
                .expirationTime(new Date(enUnaHora.getTime() + UNA_HORA)).build(), llave);

        assertThrows(JwtException.class, () -> configuracion().jwtDecoder().decode(futuro),
                "un token solo vale dentro de su ventana de vigencia");
    }

    private static CorsConfiguration corsPara(String... origenesPermitidos) {
        SecurityConfig config = configuracion();
        ReflectionTestUtils.setField(config, "allowedOrigins", origenesPermitidos);
        return config.cors().getCorsConfiguration(new MockHttpServletRequest("GET", "/eventos"));
    }

    @Test
    @DisplayName("HU01-CP-U-23 Una página web ajena no puede llamar a la API desde el navegador (CORS)")
    void HU01_CP_U_23_cors_rechaza_origenes_ajenos() {
        // Si un usuario con sesión abre una página maliciosa, esa página no debe poder leer los
        // eventos usando el navegador del usuario. CORS solo autoriza a la aplicación de FactSafe.
        CorsConfiguration cors = corsPara("http://localhost:5173");

        assertAll(
                () -> assertEquals("http://localhost:5173", cors.checkOrigin("http://localhost:5173"),
                        "la aplicación de FactSafe está autorizada"),
                () -> assertNull(cors.checkOrigin("https://sitio-malicioso.com"),
                        "cualquier otro sitio queda bloqueado"),
                () -> assertNull(cors.checkOrigin("http://localhost:5174"),
                        "ni siquiera otro puerto del mismo equipo"));
    }

    @Test
    @DisplayName("HU01-CP-U-24 CORS solo permite los métodos y cabeceras que la aplicación usa")
    void HU01_CP_U_24_cors_solo_metodos_y_cabeceras_necesarios() {
        CorsConfiguration cors = corsPara("http://localhost:5173");

        assertAll(
                () -> assertNotNull(cors.checkHttpMethod(HttpMethod.POST), "POST se usa (guardar configuración, importar)"),
                () -> assertNull(cors.checkHttpMethod(HttpMethod.PATCH), "PATCH no se usa: queda cerrado"),
                () -> assertNotNull(cors.checkHeaders(List.of("Authorization")), "Authorization lleva el token"),
                () -> assertNull(cors.checkHeaders(List.of("X-Api-Key")), "una cabecera inventada no se acepta"));
    }
}
