package es.uclm.esibuy.backend.usuarios.application.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import es.uclm.esibuy.backend.usuarios.application.port.in.ActualizarFactoresCommand;
import es.uclm.esibuy.backend.usuarios.application.port.in.ConfiguracionSeguridadResponse;
import es.uclm.esibuy.backend.usuarios.application.port.out.FactorAutenticacionRepositoryPort;
import es.uclm.esibuy.backend.usuarios.application.port.out.UsuarioRepositoryPort;
import es.uclm.esibuy.backend.usuarios.domain.exception.CredencialesInvalidasException;
import es.uclm.esibuy.backend.usuarios.domain.exception.UsuarioInvalidoException;
import es.uclm.esibuy.backend.usuarios.domain.model.DatosPersonales;
import es.uclm.esibuy.backend.usuarios.domain.model.Email;
import es.uclm.esibuy.backend.usuarios.domain.model.FactorAutenticacion;
import es.uclm.esibuy.backend.usuarios.domain.model.Rol;
import es.uclm.esibuy.backend.usuarios.domain.model.Usuario;

@ExtendWith(MockitoExtension.class)
class GestionSeguridadServiceTest {

    private static final String EMAIL = "admin@esibuy.test";
    private static final Instant VERIFICADO_EN = Instant.parse("2026-10-20T12:00:00Z");

    @Mock
    private UsuarioRepositoryPort usuarioRepository;

    @Mock
    private FactorAutenticacionRepositoryPort factorRepository;

    private GestionSeguridadService servicio;
    private Usuario usuario;

    @BeforeEach
    void configurar() {
        servicio = new GestionSeguridadService(usuarioRepository, factorRepository);
        usuario = new Usuario("u-1", new DatosPersonales("Ana", "García", null),
                new Email(EMAIL), "hash", Rol.ADMINISTRADOR, null, null);
    }

    @Test
    @DisplayName("Consulta los factores cuando el usuario todavía no tiene Authenticator")
    void consultaSinFactorConfigurado() {
        when(usuarioRepository.buscarPorCorreo(EMAIL)).thenReturn(Optional.of(usuario));
        when(factorRepository.buscarPorUsuario("u-1")).thenReturn(Optional.empty());

        ConfiguracionSeguridadResponse resultado = servicio.consultar(EMAIL);

        assertFalse(resultado.emailOtpEnabled());
        assertFalse(resultado.authenticatorEnabled());
        assertFalse(resultado.authenticatorConfigured());
        assertNull(resultado.authenticatorVerifiedAt());
    }

    @Test
    @DisplayName("No considera configurado un Authenticator cuyo alta todavía no se ha confirmado")
    void consultaFactorSinConfirmar() {
        when(usuarioRepository.buscarPorCorreo(EMAIL)).thenReturn(Optional.of(usuario));
        when(factorRepository.buscarPorUsuario("u-1"))
                .thenReturn(Optional.of(FactorAutenticacion.nuevo("u-1", "secreto-cifrado")));

        ConfiguracionSeguridadResponse resultado = servicio.consultar(EMAIL);

        assertEquals(false, resultado.authenticatorConfigured());
        assertNull(resultado.authenticatorVerifiedAt());
    }

    @Test
    @DisplayName("Devuelve la fecha de verificación de un Authenticator confirmado")
    void consultaFactorConfirmado() {
        when(usuarioRepository.buscarPorCorreo(EMAIL)).thenReturn(Optional.of(usuario));
        when(factorRepository.buscarPorUsuario("u-1")).thenReturn(Optional.of(
                FactorAutenticacion.reconstruir("f-1", "u-1", "secreto-cifrado", true, VERIFICADO_EN, null)));

        ConfiguracionSeguridadResponse resultado = servicio.consultar(EMAIL);

        assertTrue(resultado.authenticatorConfigured());
        assertEquals(VERIFICADO_EN, resultado.authenticatorVerifiedAt());
    }

    @Test
    @DisplayName("Actualiza las preferencias y persiste el usuario")
    void actualizaPreferencias() {
        when(usuarioRepository.buscarPorCorreo(EMAIL)).thenReturn(Optional.of(usuario));
        when(factorRepository.buscarPorUsuario("u-1")).thenReturn(Optional.empty());

        ConfiguracionSeguridadResponse resultado = servicio.actualizar(
                EMAIL, new ActualizarFactoresCommand(true, false));

        assertTrue(resultado.emailOtpEnabled());
        assertEquals(false, resultado.authenticatorEnabled());
        assertEquals(false, resultado.authenticatorConfigured());
        verify(usuarioRepository).guardar(usuario);
    }

    @Test
    @DisplayName("Permite activar Authenticator cuando el factor ya está confirmado")
    void activaAuthenticatorConfirmado() {
        when(usuarioRepository.buscarPorCorreo(EMAIL)).thenReturn(Optional.of(usuario));
        when(factorRepository.buscarPorUsuario("u-1")).thenReturn(Optional.of(
                FactorAutenticacion.reconstruir("f-1", "u-1", "secreto-cifrado", true, VERIFICADO_EN, null)));

        ConfiguracionSeguridadResponse resultado = servicio.actualizar(
                EMAIL, new ActualizarFactoresCommand(false, true));

        assertFalse(resultado.emailOtpEnabled());
        assertTrue(resultado.authenticatorEnabled());
        assertTrue(resultado.authenticatorConfigured());
        assertEquals(VERIFICADO_EN, resultado.authenticatorVerifiedAt());
        verify(usuarioRepository).guardar(usuario);
    }

    @Test
    @DisplayName("No permite activar Authenticator si no está confirmado")
    void rechazaActivarAuthenticatorSinConfirmar() {
        when(usuarioRepository.buscarPorCorreo(EMAIL)).thenReturn(Optional.of(usuario));
        when(factorRepository.buscarPorUsuario("u-1"))
                .thenReturn(Optional.of(FactorAutenticacion.nuevo("u-1", "secreto-cifrado")));

        assertThrows(UsuarioInvalidoException.class, () -> servicio.actualizar(
                EMAIL, new ActualizarFactoresCommand(true, true)));

        verify(usuarioRepository, never()).guardar(usuario);
    }

    @Test
    @DisplayName("Rechaza consultar o actualizar un usuario inexistente")
    void rechazaUsuarioInexistente() {
        when(usuarioRepository.buscarPorCorreo("desconocido@esibuy.test")).thenReturn(Optional.empty());

        assertThrows(CredencialesInvalidasException.class,
                () -> servicio.consultar("desconocido@esibuy.test"));
        assertThrows(CredencialesInvalidasException.class,
                () -> servicio.actualizar("desconocido@esibuy.test", new ActualizarFactoresCommand(true, false)));
    }
}
