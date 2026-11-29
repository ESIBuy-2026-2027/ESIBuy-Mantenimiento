package es.uclm.esibuy.backend.valoraciones.application.service;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.reset;
import static org.mockito.Mockito.verifyNoInteractions;

import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.AuthenticationCredentialsNotFoundException;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.junit.jupiter.SpringJUnitConfig;

import es.uclm.esibuy.backend.valoraciones.application.port.in.ConsultaValoracionesUseCase;
import es.uclm.esibuy.backend.valoraciones.application.port.in.EstadisticasValoracionesAdministradorUseCase;
import es.uclm.esibuy.backend.valoraciones.application.port.in.ValoracionProductosUseCase;
import es.uclm.esibuy.backend.valoraciones.application.port.in.ValorarProductoCommand;
import es.uclm.esibuy.backend.valoraciones.application.port.out.ClienteEnSesionPort;
import es.uclm.esibuy.backend.valoraciones.application.port.out.ComprasPort;
import es.uclm.esibuy.backend.valoraciones.application.port.out.ProductosPort;
import es.uclm.esibuy.backend.valoraciones.application.port.out.ValoracionRepositoryPort;
import es.uclm.esibuy.backend.valoraciones.application.service.EstadisticasValoracionesAdministradorService;
import es.uclm.esibuy.backend.valoraciones.domain.exception.ProductoNoCompradoException;

// Seguridad en la capa de negocio (R8): valorar un producto exige el rol CLIENTE y que el correo del comando sea el
// de la sesión; consultar las valoraciones de un producto, el rol CLIENTE. Las anotaciones solo se evalúan con
// Spring, así que se usa un contexto mínimo (sin MongoDB) con los servicios reales y dobles de los puertos de salida.
// PENDIENTE DE CONFIRMAR CON EL EQUIPO: casos HU13-CP12 y HU13-CP16, propuestos.
@SpringJUnitConfig(SeguridadValoracionesServiceTest.Configuracion.class)
class SeguridadValoracionesServiceTest {

    private static final String CLIENTE = "cliente@esibuy.test";
    private static final String OTRO_CLIENTE = "otro@esibuy.test";

    @Configuration
    @EnableMethodSecurity
    static class Configuracion {
        @Bean
        ValoracionRepositoryPort valoracionRepository() {
            return mock(ValoracionRepositoryPort.class);
        }

        @Bean
        ClienteEnSesionPort clienteEnSesion() {
            return mock(ClienteEnSesionPort.class);
        }

        @Bean
        ComprasPort compras() {
            return mock(ComprasPort.class);
        }

        @Bean
        ProductosPort productos() {
            return mock(ProductosPort.class);
        }

        @Bean
        ValoracionProductosUseCase valoracionProductos(ValoracionRepositoryPort valoracionRepository,
                ClienteEnSesionPort clienteEnSesion, ComprasPort compras, ProductosPort productos) {
            return new ValoracionProductosService(valoracionRepository, clienteEnSesion, compras, productos);
        }

        @Bean
        ConsultaValoracionesUseCase consultaValoraciones(ValoracionRepositoryPort valoracionRepository,
                ClienteEnSesionPort clienteEnSesion, ComprasPort compras) {
            return new ConsultaValoracionesService(valoracionRepository, clienteEnSesion, compras);
        }

        @Bean
        EstadisticasValoracionesAdministradorUseCase estadisticasValoracionesAdministrador(
                ValoracionRepositoryPort valoracionRepository) {
            return new EstadisticasValoracionesAdministradorService(valoracionRepository);
        }
    }

    @Autowired
    private ValoracionRepositoryPort valoracionRepository;
    @Autowired
    private ClienteEnSesionPort clienteEnSesion;
    @Autowired
    private ComprasPort compras;
    @Autowired
    private ProductosPort productos;
    @Autowired
    private ValoracionProductosUseCase valoracionProductos;
    @Autowired
    private ConsultaValoracionesUseCase consultaValoraciones;
    @Autowired
    private EstadisticasValoracionesAdministradorUseCase estadisticasValoracionesAdministrador;

    @BeforeEach
    void limpiarDobles() {
        reset(valoracionRepository, clienteEnSesion, compras, productos);
    }

    private static ValorarProductoCommand valoracionDe(String email) {
        return new ValorarProductoCommand(email, "p-1", 4, "Buena calidad");
    }

    private void comprobarQueNoSeTocaNada() {
        verifyNoInteractions(valoracionRepository, clienteEnSesion, compras, productos);
    }

    @Test
    @WithMockUser(username = "vendedor@esibuy.test", roles = "VENDEDOR")
    @DisplayName("HU13-CP12: un vendedor no puede valorar un producto")
    void unVendedorNoValora() {
        ValorarProductoCommand valoracion = valoracionDe("vendedor@esibuy.test");
        assertThrows(AccessDeniedException.class, () -> valoracionProductos.valorar(valoracion));
        comprobarQueNoSeTocaNada();
    }

    @Test
    @WithMockUser(username = "admin@esibuy.test", roles = "ADMINISTRADOR")
    @DisplayName("HU13-CP12: un administrador no puede valorar un producto")
    void unAdministradorNoValora() {
        ValorarProductoCommand valoracion = valoracionDe("admin@esibuy.test");
        assertThrows(AccessDeniedException.class, () -> valoracionProductos.valorar(valoracion));
        comprobarQueNoSeTocaNada();
    }

    @Test
    @WithMockUser(username = CLIENTE, roles = "CLIENTE")
    @DisplayName("HU13-CP12: un cliente no puede valorar con el correo de otro cliente y no se toca nada")
    void unClienteNoValoraConElCorreoDeOtro() {
        ValorarProductoCommand valoracion = valoracionDe(OTRO_CLIENTE);
        assertThrows(AccessDeniedException.class, () -> valoracionProductos.valorar(valoracion));
        comprobarQueNoSeTocaNada();
    }

    @Test
    @WithMockUser(username = CLIENTE, roles = "CLIENTE")
    @DisplayName("HU13-CP12: un cliente sí valora con su correo (llega el rechazo de negocio, no el de seguridad)")
    void unClienteValoraConSuPropioCorreo() {
        ValorarProductoCommand valoracion = valoracionDe(CLIENTE);
        assertThrows(ProductoNoCompradoException.class, () -> valoracionProductos.valorar(valoracion));
    }

    @Test
    @DisplayName("HU13-CP12: sin sesión se rechaza valorar un producto")
    void sinSesionSeRechazaValorar() {
        ValorarProductoCommand valoracion = valoracionDe(CLIENTE);
        assertThrows(AuthenticationCredentialsNotFoundException.class,
                () -> valoracionProductos.valorar(valoracion));
        comprobarQueNoSeTocaNada();
    }

    @Test
    @WithMockUser(username = "vendedor@esibuy.test", roles = "VENDEDOR")
    @DisplayName("HU13-CP16: un vendedor no puede consultar las valoraciones de un producto")
    void unVendedorNoConsultaValoraciones() {
        assertThrows(AccessDeniedException.class, () -> consultaValoraciones.consultarPorProducto("p-1"));
        comprobarQueNoSeTocaNada();
    }

    @Test
    @WithMockUser(username = "admin@esibuy.test", roles = "ADMINISTRADOR")
    @DisplayName("HU13-CP16: un administrador no puede consultar las valoraciones de un producto")
    void unAdministradorNoConsultaValoraciones() {
        assertThrows(AccessDeniedException.class, () -> consultaValoraciones.consultarPorProducto("p-1"));
        comprobarQueNoSeTocaNada();
    }

    @Test
    @WithMockUser(username = CLIENTE, roles = "CLIENTE")
    @DisplayName("HU13-CP16: un cliente sí consulta las valoraciones de un producto")
    void unClienteConsultaValoraciones() {
        assertTrue(consultaValoraciones.consultarPorProducto("p-1").isEmpty());
    }


    @Test
    @WithMockUser(username = "vendedor@esibuy.test", roles = "VENDEDOR")
    @DisplayName("CLI-04: un vendedor no puede consultar el estado de compra y valoración")
    void vendedorNoConsultaEstado() {
        assertThrows(AccessDeniedException.class,
                () -> consultaValoraciones.consultarEstado("vendedor@esibuy.test", "p-1"));
        comprobarQueNoSeTocaNada();
    }

    @Test
    @WithMockUser(username = CLIENTE, roles = "CLIENTE")
    @DisplayName("CLI-04: un cliente no puede consultar el estado usando el correo de otro cliente")
    void clienteNoConsultaEstadoDeOtro() {
        assertThrows(AccessDeniedException.class,
                () -> consultaValoraciones.consultarEstado(OTRO_CLIENTE, "p-1"));
        comprobarQueNoSeTocaNada();
    }

    @Test
    @DisplayName("CLI-04: sin sesión no se puede consultar el estado")
    void sinSesionNoConsultaEstado() {
        assertThrows(AuthenticationCredentialsNotFoundException.class,
                () -> consultaValoraciones.consultarEstado(CLIENTE, "p-1"));
        comprobarQueNoSeTocaNada();
    }

    @Test
    @WithMockUser(username = "admin@esibuy.test", roles = "ADMINISTRADOR")
    @DisplayName("HU546-CP09: cualquier administrador puede consultar la distribución global de valoraciones")
    void administradorConsultaEstadisticasGlobales() {
        assertTrue(estadisticasValoracionesAdministrador.consultar(List.of()).distribucion().stream()
                .allMatch(frecuencia -> frecuencia.numero() == 0));
        comprobarQueNoSeTocaNada();
    }

    @Test
    @WithMockUser(username = CLIENTE, roles = "CLIENTE")
    @DisplayName("HU546-CP09: un cliente no puede consultar la distribución global de valoraciones")
    void clienteNoConsultaEstadisticasGlobales() {
        assertThrows(AccessDeniedException.class,
                () -> estadisticasValoracionesAdministrador.consultar(List.of()));
        comprobarQueNoSeTocaNada();
    }

    @Test
    @DisplayName("HU546-CP09: sin sesión no se puede consultar la distribución global de valoraciones")
    void sinSesionNoConsultaEstadisticasGlobales() {
        assertThrows(AuthenticationCredentialsNotFoundException.class,
                () -> estadisticasValoracionesAdministrador.consultar(List.of()));
        comprobarQueNoSeTocaNada();
    }

    @Test
    @DisplayName("HU13-CP16: sin sesión se rechaza consultar las valoraciones de un producto")
    void sinSesionSeRechazaConsultarValoraciones() {
        assertThrows(AuthenticationCredentialsNotFoundException.class,
                () -> consultaValoraciones.consultarPorProducto("p-1"));
        comprobarQueNoSeTocaNada();
    }
}
