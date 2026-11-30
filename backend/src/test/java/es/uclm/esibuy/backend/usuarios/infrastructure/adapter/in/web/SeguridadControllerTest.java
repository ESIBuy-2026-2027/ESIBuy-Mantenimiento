package es.uclm.esibuy.backend.usuarios.infrastructure.adapter.in.web;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Instant;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.http.ResponseEntity;

import es.uclm.esibuy.backend.usuarios.application.port.in.AltaAuthenticator;
import es.uclm.esibuy.backend.usuarios.application.port.in.AuthenticatorUseCase;
import es.uclm.esibuy.backend.usuarios.application.port.in.ConfiguracionSeguridadResponse;
import es.uclm.esibuy.backend.usuarios.application.port.in.GestionSeguridadUseCase;
import es.uclm.esibuy.backend.usuarios.application.port.in.VerificarCodigoAuthenticatorCommand;

class SeguridadControllerTest {

    private static final String EMAIL = "cliente@esibuy.test";
    private static final Instant VERIFICADO_EN = Instant.parse("2026-10-20T12:00:00Z");

    private GestionSeguridadUseCase gestionSeguridad;
    private AuthenticatorUseCase authenticator;
    private SeguridadController controller;
    private Authentication autenticacion;

    @BeforeEach
    void configurar() {
        gestionSeguridad = mock(GestionSeguridadUseCase.class);
        authenticator = mock(AuthenticatorUseCase.class);
        autenticacion = mock(Authentication.class);
        when(autenticacion.getName()).thenReturn(EMAIL);
        controller = new SeguridadController(gestionSeguridad, authenticator);
    }

    @Test
    @DisplayName("Consulta los factores de seguridad del usuario autenticado")
    void consultaFactoresDelUsuarioAutenticado() {
        when(gestionSeguridad.consultar(EMAIL)).thenReturn(
                new ConfiguracionSeguridadResponse(true, true, true, VERIFICADO_EN));

        FactoresSeguridadResponse resultado = controller.consultar(autenticacion);

        assertEquals(true, resultado.emailOtpEnabled());
        assertEquals(true, resultado.authenticatorEnabled());
        assertEquals(true, resultado.authenticatorConfigured());
        assertEquals(VERIFICADO_EN, resultado.authenticatorVerifiedAt());
        verify(gestionSeguridad).consultar(EMAIL);
    }

    @Test
    @DisplayName("Actualiza los factores utilizando el correo de la sesión y el comando de la petición")
    void actualizaFactoresDelUsuarioAutenticado() {
        ActualizarFactoresRequest request = new ActualizarFactoresRequest(false, true);
        when(gestionSeguridad.actualizar(EMAIL, request.aComando())).thenReturn(
                new ConfiguracionSeguridadResponse(false, true, true, VERIFICADO_EN));

        FactoresSeguridadResponse resultado = controller.actualizar(request, autenticacion);

        assertEquals(false, resultado.emailOtpEnabled());
        assertEquals(true, resultado.authenticatorEnabled());
        assertEquals(true, resultado.authenticatorConfigured());
        verify(gestionSeguridad).actualizar(EMAIL, request.aComando());
    }

    @Test
    @DisplayName("Inicia el alta de Authenticator y devuelve el QR generado")
    void iniciaAltaAuthenticator() {
        when(authenticator.prepararAlta(EMAIL)).thenReturn(new AltaAuthenticator("data:image/png;base64,abc"));

        AltaAuthenticatorResponse resultado = controller.iniciarAltaAuthenticator(autenticacion);

        assertEquals("data:image/png;base64,abc", resultado.qr());
        verify(authenticator).prepararAlta(EMAIL);
    }

    @Test
    @DisplayName("Verifica el código TOTP del usuario autenticado y responde sin contenido")
    void verificaCodigoAuthenticator() {
        VerificarCodigoRequest request = new VerificarCodigoRequest("123456");

        ResponseEntity<Void> resultado = controller.verificarAltaAuthenticator(request, autenticacion);

        assertEquals(HttpStatus.NO_CONTENT, resultado.getStatusCode());
        assertNull(resultado.getBody());
        verify(authenticator).verificarCodigo(
                new VerificarCodigoAuthenticatorCommand(EMAIL, "123456"));
    }
}
