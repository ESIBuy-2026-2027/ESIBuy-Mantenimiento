package es.uclm.esibuy.backend.alertas.application.service;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.reset;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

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

import es.uclm.esibuy.backend.alertas.application.port.in.CambioProducto;
import es.uclm.esibuy.backend.alertas.application.port.in.CambioProducto.Situacion;
import es.uclm.esibuy.backend.alertas.application.port.in.ConsultaAlertasUseCase;
import es.uclm.esibuy.backend.alertas.application.port.in.GeneracionAlertasUseCase;
import es.uclm.esibuy.backend.alertas.application.port.in.GestionAlertasUseCase;
import es.uclm.esibuy.backend.alertas.application.port.in.ProductoNuevo;
import es.uclm.esibuy.backend.alertas.application.port.out.AlertaRepositoryPort;
import es.uclm.esibuy.backend.alertas.application.port.out.CategoriasFavoritasPort;
import es.uclm.esibuy.backend.alertas.application.port.out.CategoriasPort;
import es.uclm.esibuy.backend.alertas.application.port.out.ClienteEnSesionPort;
import es.uclm.esibuy.backend.alertas.application.port.out.FavoritosPort;
import es.uclm.esibuy.backend.alertas.application.port.out.ProductosPort;
import es.uclm.esibuy.backend.alertas.application.port.out.TiposClientePort;
import es.uclm.esibuy.backend.alertas.domain.model.Alerta;
import es.uclm.esibuy.backend.alertas.domain.model.AlertaPage;
import es.uclm.esibuy.backend.alertas.domain.model.TipoAlerta;

// Seguridad en la capa de negocio (R8): un cliente solo consulta, marca como leídas (AB#531) y elimina (AB#532) sus
// alertas, y las alertas solo se generan desde un
// cambio de producto hecho por un vendedor (modificar o activar) o por un cliente (cancelar un pedido repone stock).
// Las anotaciones solo se evalúan con Spring: contexto mínimo (sin MongoDB) con los servicios reales y dobles.
// PENDIENTE DE CONFIRMAR CON EL EQUIPO: caso HU529-CP10, propuesto.
@SpringJUnitConfig(SeguridadAlertasServiceTest.Configuracion.class)
class SeguridadAlertasServiceTest {

    private static final String CLIENTE = "cliente@esibuy.test";
    private static final CambioProducto SIN_CAMBIOS = new CambioProducto("p-1", "Teclado", "https://img.test/p.png",
            new Situacion(BigDecimal.TEN, BigDecimal.TEN, true), new Situacion(BigDecimal.TEN, BigDecimal.TEN, true));
    private static final ProductoNuevo NUEVO = new ProductoNuevo("p-1", "Teclado", "https://img.test/p.png", "cat-1",
            "v-1");

    @Configuration
    @EnableMethodSecurity
    static class Configuracion {
        @Bean
        AlertaRepositoryPort alertaRepository() {
            return mock(AlertaRepositoryPort.class);
        }

        @Bean
        ClienteEnSesionPort clienteEnSesion() {
            return mock(ClienteEnSesionPort.class);
        }

        @Bean
        FavoritosPort favoritos() {
            return mock(FavoritosPort.class);
        }

        @Bean
        TiposClientePort tiposCliente() {
            return mock(TiposClientePort.class);
        }

        @Bean
        CategoriasFavoritasPort categoriasFavoritas() {
            return mock(CategoriasFavoritasPort.class);
        }

        @Bean
        ProductosPort productos() {
            return mock(ProductosPort.class);
        }

        @Bean
        CategoriasPort categorias() {
            return mock(CategoriasPort.class);
        }

        @Bean
        ConsultaAlertasUseCase consulta(AlertaRepositoryPort repositorio, ClienteEnSesionPort sesion,
                TiposClientePort tipos, ProductosPort productos, CategoriasPort categorias) {
            return new ConsultaAlertasService(repositorio, sesion, tipos, productos, categorias);
        }

        @Bean
        GeneracionAlertasUseCase generacion(AlertaRepositoryPort repositorio, FavoritosPort favoritos,
                TiposClientePort tipos, CategoriasFavoritasPort categoriasFavoritas) {
            return new GeneracionAlertasService(repositorio, favoritos, tipos, categoriasFavoritas,
                    Clock.systemUTC());
        }

        @Bean
        GestionAlertasUseCase gestion(AlertaRepositoryPort repositorio, ClienteEnSesionPort sesion) {
            return new GestionAlertasService(repositorio, sesion);
        }
    }

    @Autowired
    private AlertaRepositoryPort alertaRepository;
    @Autowired
    private ClienteEnSesionPort clienteEnSesion;
    @Autowired
    private ConsultaAlertasUseCase consulta;
    @Autowired
    private GeneracionAlertasUseCase generacion;
    @Autowired
    private GestionAlertasUseCase gestion;

    @BeforeEach
    void limpiarDobles() {
        reset(alertaRepository, clienteEnSesion);
    }

    @Test
    @WithMockUser(username = CLIENTE, roles = "CLIENTE")
    @DisplayName("HU529-CP10: el cliente consulta sus propias alertas")
    void elClienteConsultaLasSuyas() {
        when(clienteEnSesion.idPorCorreo(CLIENTE)).thenReturn("c-1");
        when(alertaRepository.buscarPorCliente("c-1", 0, 10)).thenReturn(new AlertaPage(List.of(), 0, 10, 0));

        assertDoesNotThrow(() -> consulta.consultar(CLIENTE, 0, 10));
    }

    @Test
    @WithMockUser(username = CLIENTE, roles = "CLIENTE")
    @DisplayName("HU529-CP10: un cliente no puede consultar las alertas de otro cliente")
    void unClienteNoConsultaLasDeOtro() {
        assertThrows(AccessDeniedException.class, () -> consulta.consultar("otro@esibuy.test", 0, 10));
        verifyNoInteractions(clienteEnSesion, alertaRepository);
    }

    @Test
    @WithMockUser(username = CLIENTE, roles = "VENDEDOR")
    @DisplayName("HU529-CP10: un vendedor no consulta alertas de clientes, aunque use el mismo correo")
    void unVendedorNoConsultaAlertas() {
        assertThrows(AccessDeniedException.class, () -> consulta.consultar(CLIENTE, 0, 10));
    }

    @Test
    @WithMockUser(username = CLIENTE, roles = "ADMINISTRADOR")
    @DisplayName("HU529-CP10: un administrador no consulta alertas de clientes")
    void unAdministradorNoConsultaAlertas() {
        assertThrows(AccessDeniedException.class, () -> consulta.consultar(CLIENTE, 0, 10));
    }

    @Test
    @DisplayName("HU529-CP10: sin sesión no se consultan ni se generan alertas")
    void sinSesionSeRechaza() {
        assertThrows(AuthenticationCredentialsNotFoundException.class, () -> consulta.consultar(CLIENTE, 0, 10));
        assertThrows(AuthenticationCredentialsNotFoundException.class, () -> generacion.notificarCambio(SIN_CAMBIOS));
    }

    @Test
    @WithMockUser(username = "vendedor@esibuy.test", roles = "VENDEDOR")
    @DisplayName("HU529-CP10: un vendedor genera alertas al cambiar su producto")
    void unVendedorGeneraAlertas() {
        assertDoesNotThrow(() -> generacion.notificarCambio(SIN_CAMBIOS));
    }

    @Test
    @WithMockUser(username = CLIENTE, roles = "CLIENTE")
    @DisplayName("HU529-CP10: un cliente genera alertas al reponerse stock por la cancelación de su pedido")
    void unClienteGeneraAlertas() {
        assertDoesNotThrow(() -> generacion.notificarCambio(SIN_CAMBIOS));
    }

    @Test
    @WithMockUser(username = "admin@esibuy.test", roles = "ADMINISTRADOR")
    @DisplayName("HU529-CP10: un administrador no genera alertas: solo lee los productos de los vendedores")
    void unAdministradorNoGeneraAlertas() {
        assertThrows(AccessDeniedException.class, () -> generacion.notificarCambio(SIN_CAMBIOS));
    }

    // Producto nuevo de una categoría favorita (AB#530): solo lo genera el vendedor al activar su producto.
    // PENDIENTE DE CONFIRMAR CON EL EQUIPO: caso HU530-CP06, propuesto.
    @Test
    @WithMockUser(username = "vendedor@esibuy.test", roles = "VENDEDOR")
    @DisplayName("HU530-CP06: un vendedor genera las alertas de producto nuevo al activar su producto")
    void unVendedorGeneraAlertasDeProductoNuevo() {
        assertDoesNotThrow(() -> generacion.notificarProductoNuevo(NUEVO));
    }

    @Test
    @WithMockUser(username = CLIENTE, roles = "CLIENTE")
    @DisplayName("HU530-CP06: un cliente no genera alertas de producto nuevo")
    void unClienteNoGeneraAlertasDeProductoNuevo() {
        assertThrows(AccessDeniedException.class, () -> generacion.notificarProductoNuevo(NUEVO));
        verifyNoInteractions(alertaRepository);
    }

    @Test
    @WithMockUser(username = "admin@esibuy.test", roles = "ADMINISTRADOR")
    @DisplayName("HU530-CP06: un administrador no genera alertas de producto nuevo")
    void unAdministradorNoGeneraAlertasDeProductoNuevo() {
        assertThrows(AccessDeniedException.class, () -> generacion.notificarProductoNuevo(NUEVO));
        verifyNoInteractions(alertaRepository);
    }

    @Test
    @DisplayName("HU530-CP06: sin sesión no se generan alertas de producto nuevo")
    void sinSesionNoSeGeneranAlertasDeProductoNuevo() {
        assertThrows(AuthenticationCredentialsNotFoundException.class,
                () -> generacion.notificarProductoNuevo(NUEVO));
        verifyNoInteractions(alertaRepository);
    }

    // Marcar como leídas (AB#531). PENDIENTE DE CONFIRMAR CON EL EQUIPO: caso HU531-CP03, propuesto.
    @Test
    @WithMockUser(username = CLIENTE, roles = "CLIENTE")
    @DisplayName("HU531-CP03: el cliente marca como leída una alerta propia")
    void elClienteMarcaComoLeidaLaSuya() {
        Alerta suya = new Alerta("a-1", "c-1", "p-1", TipoAlerta.DISPONIBILIDAD, Instant.now(), true, null);
        when(clienteEnSesion.idPorCorreo(CLIENTE)).thenReturn("c-1");
        when(alertaRepository.buscarPorIdYCliente("a-1", "c-1")).thenReturn(Optional.of(suya));

        assertDoesNotThrow(() -> gestion.marcarComoLeida(CLIENTE, "a-1"));
    }

    @Test
    @WithMockUser(username = CLIENTE, roles = "CLIENTE")
    @DisplayName("HU531-CP03: un cliente no puede marcar como leídas las alertas de otro cliente")
    void unClienteNoMarcaLasDeOtro() {
        assertThrows(AccessDeniedException.class, () -> gestion.marcarComoLeida("otro@esibuy.test", "a-1"));
        verifyNoInteractions(clienteEnSesion, alertaRepository);
    }

    @Test
    @WithMockUser(username = CLIENTE, roles = "VENDEDOR")
    @DisplayName("HU531-CP03: un vendedor no marca alertas como leídas, aunque use el mismo correo")
    void unVendedorNoMarcaAlertas() {
        assertThrows(AccessDeniedException.class, () -> gestion.marcarComoLeida(CLIENTE, "a-1"));
        verifyNoInteractions(clienteEnSesion, alertaRepository);
    }

    @Test
    @WithMockUser(username = CLIENTE, roles = "ADMINISTRADOR")
    @DisplayName("HU531-CP03: un administrador no marca alertas como leídas")
    void unAdministradorNoMarcaAlertas() {
        assertThrows(AccessDeniedException.class, () -> gestion.marcarComoLeida(CLIENTE, "a-1"));
        verifyNoInteractions(clienteEnSesion, alertaRepository);
    }

    @Test
    @DisplayName("HU531-CP03: sin sesión no se marcan alertas como leídas")
    void sinSesionNoSeMarcan() {
        assertThrows(AuthenticationCredentialsNotFoundException.class, () -> gestion.marcarComoLeida(CLIENTE, "a-1"));
    }

    // Marcar todas como leídas (AB#530). PENDIENTE DE CONFIRMAR CON EL EQUIPO: caso HU530-CP25, propuesto.
    @Test
    @WithMockUser(username = CLIENTE, roles = "CLIENTE")
    @DisplayName("HU530-CP25: el cliente marca todas sus alertas como leídas con su propio correo")
    void elClienteMarcaTodasLasSuyas() {
        when(clienteEnSesion.idPorCorreo(CLIENTE)).thenReturn("c-1");

        assertDoesNotThrow(() -> gestion.marcarTodasComoLeidas(CLIENTE));
    }

    @Test
    @WithMockUser(username = CLIENTE, roles = "CLIENTE")
    @DisplayName("HU530-CP25: un cliente no puede marcar como leídas todas las alertas de otro cliente")
    void unClienteNoMarcaTodasLasDeOtro() {
        assertThrows(AccessDeniedException.class, () -> gestion.marcarTodasComoLeidas("otro@esibuy.test"));
        verifyNoInteractions(clienteEnSesion, alertaRepository);
    }

    @Test
    @WithMockUser(username = CLIENTE, roles = "VENDEDOR")
    @DisplayName("HU530-CP25: un vendedor no marca todas las alertas como leídas, aunque use el mismo correo")
    void unVendedorNoMarcaTodas() {
        assertThrows(AccessDeniedException.class, () -> gestion.marcarTodasComoLeidas(CLIENTE));
        verifyNoInteractions(clienteEnSesion, alertaRepository);
    }

    @Test
    @WithMockUser(username = CLIENTE, roles = "ADMINISTRADOR")
    @DisplayName("HU530-CP25: un administrador no marca todas las alertas como leídas")
    void unAdministradorNoMarcaTodas() {
        assertThrows(AccessDeniedException.class, () -> gestion.marcarTodasComoLeidas(CLIENTE));
        verifyNoInteractions(clienteEnSesion, alertaRepository);
    }

    @Test
    @DisplayName("HU530-CP25: sin sesión no se marcan todas las alertas como leídas")
    void sinSesionNoSeMarcanTodas() {
        assertThrows(AuthenticationCredentialsNotFoundException.class, () -> gestion.marcarTodasComoLeidas(CLIENTE));
        verifyNoInteractions(clienteEnSesion, alertaRepository);
    }

    // Eliminar (AB#532). PENDIENTE DE CONFIRMAR CON EL EQUIPO: caso HU532-CP02, propuesto.
    @Test
    @WithMockUser(username = CLIENTE, roles = "CLIENTE")
    @DisplayName("HU532-CP02: el cliente elimina una alerta propia")
    void elClienteEliminaLaSuya() {
        when(clienteEnSesion.idPorCorreo(CLIENTE)).thenReturn("c-1");
        when(alertaRepository.eliminarPorIdYCliente("a-1", "c-1")).thenReturn(true);

        assertDoesNotThrow(() -> gestion.eliminar(CLIENTE, "a-1"));
    }

    @Test
    @WithMockUser(username = CLIENTE, roles = "CLIENTE")
    @DisplayName("HU532-CP02: un cliente no puede eliminar las alertas de otro cliente")
    void unClienteNoEliminaLasDeOtro() {
        assertThrows(AccessDeniedException.class, () -> gestion.eliminar("otro@esibuy.test", "a-1"));
        verifyNoInteractions(clienteEnSesion, alertaRepository);
    }

    @Test
    @WithMockUser(username = CLIENTE, roles = "VENDEDOR")
    @DisplayName("HU532-CP02: un vendedor no elimina alertas, aunque use el mismo correo")
    void unVendedorNoEliminaAlertas() {
        assertThrows(AccessDeniedException.class, () -> gestion.eliminar(CLIENTE, "a-1"));
        verifyNoInteractions(clienteEnSesion, alertaRepository);
    }

    @Test
    @WithMockUser(username = CLIENTE, roles = "ADMINISTRADOR")
    @DisplayName("HU532-CP02: un administrador no elimina alertas")
    void unAdministradorNoEliminaAlertas() {
        assertThrows(AccessDeniedException.class, () -> gestion.eliminar(CLIENTE, "a-1"));
        verifyNoInteractions(clienteEnSesion, alertaRepository);
    }

    @Test
    @DisplayName("HU532-CP02: sin sesión no se eliminan alertas")
    void sinSesionNoSeEliminan() {
        assertThrows(AuthenticationCredentialsNotFoundException.class, () -> gestion.eliminar(CLIENTE, "a-1"));
        verifyNoInteractions(clienteEnSesion, alertaRepository);
    }
}
