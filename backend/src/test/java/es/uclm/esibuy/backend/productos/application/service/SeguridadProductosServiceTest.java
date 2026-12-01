package es.uclm.esibuy.backend.productos.application.service;

import static org.junit.jupiter.api.Assertions.assertAll;
import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.reset;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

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

import es.uclm.esibuy.backend.productos.application.port.in.CatalogoProductosUseCase;
import es.uclm.esibuy.backend.productos.application.port.in.ConteoProductosUseCase;
import es.uclm.esibuy.backend.productos.application.port.in.CrearProductoCommand;
import es.uclm.esibuy.backend.productos.application.port.in.ExistenciasProductosUseCase;
import es.uclm.esibuy.backend.productos.application.port.in.ValoracionesProductoUseCase;
import es.uclm.esibuy.backend.productos.application.port.in.GestionProductosUseCase;
import es.uclm.esibuy.backend.productos.application.port.in.ListadoProductosUseCase;
import es.uclm.esibuy.backend.productos.application.port.in.ModificarProductoCommand;
import es.uclm.esibuy.backend.productos.application.port.in.SupervisionProductosUseCase;
import es.uclm.esibuy.backend.categorias.application.port.out.CategoriaRepositoryPort;
import es.uclm.esibuy.backend.productos.application.port.out.AlertasFavoritosPort;
import es.uclm.esibuy.backend.productos.application.port.out.AnalisisImagenPort;
import es.uclm.esibuy.backend.productos.application.port.out.ProductoRepositoryPort;
import es.uclm.esibuy.backend.productos.application.port.out.UsuarioEnSesionPort;
import es.uclm.esibuy.backend.productos.application.port.out.VendedorPort;
import es.uclm.esibuy.backend.productos.domain.exception.ProductoNoEncontradoException;

// Seguridad en la capa de negocio (R8): cada caso de uso de productos exige su rol y, si recibe el correo del
// vendedor, que sea el de la sesión. Las anotaciones solo se evalúan con Spring, así que se usa un contexto mínimo
// (sin MongoDB) con los servicios reales y dobles de prueba de los puertos de salida.
// PENDIENTE DE CONFIRMAR CON EL EQUIPO: casos HU31-CP28 y HU8-CP15, propuestos. Los casos HU16-CP10 (activar y
// desactivar) y HU8-CP15 (detalle de un producto del catálogo) tienen sus propios tests, al final.
@SpringJUnitConfig(SeguridadProductosServiceTest.Configuracion.class)
class SeguridadProductosServiceTest {

    private static final String VENDEDOR = "vendedor@esibuy.test";
    private static final String OTRO_VENDEDOR = "otro@esibuy.test";
    private static final String CLIENTE = "cliente@esibuy.test";

    @Configuration
    @EnableMethodSecurity
    static class Configuracion {
        @Bean
        CategoriaRepositoryPort categoriaRepository() {
            return mock(CategoriaRepositoryPort.class);
        }

        @Bean
        ProductoRepositoryPort productoRepository() {
            return mock(ProductoRepositoryPort.class);
        }

        @Bean
        UsuarioEnSesionPort usuarioEnSesion() {
            return mock(UsuarioEnSesionPort.class);
        }

        @Bean
        VendedorPort vendedorPort() {
            return mock(VendedorPort.class);
        }

        @Bean
        AnalisisImagenPort analisisImagen() {
            return mock(AnalisisImagenPort.class);
        }

        @Bean
        AlertasFavoritosPort alertasFavoritos() {
            return mock(AlertasFavoritosPort.class);
        }

        @Bean
        GestionProductosUseCase gestion(ProductoRepositoryPort repositorio,
                CategoriaRepositoryPort categorias, UsuarioEnSesionPort sesion, AnalisisImagenPort analisisImagen,
                AlertasFavoritosPort alertas) {
            return new GestionProductosService(repositorio, categorias, sesion, analisisImagen, alertas);
        }

        @Bean
        ListadoProductosUseCase listado(ProductoRepositoryPort repositorio, UsuarioEnSesionPort sesion) {
            return new ListadoProductosService(repositorio, sesion);
        }

        @Bean
        SupervisionProductosUseCase supervision(ProductoRepositoryPort repositorio, VendedorPort vendedores) {
            return new SupervisionProductosService(repositorio, vendedores);
        }

        @Bean
        ConteoProductosUseCase conteo(ProductoRepositoryPort repositorio) {
            return new ConteoProductosService(repositorio);
        }

        @Bean
        CatalogoProductosUseCase catalogo(ProductoRepositoryPort repositorio, VendedorPort vendedores,
                UsuarioEnSesionPort sesion) {
            return new CatalogoProductosService(repositorio, vendedores, sesion);
        }

        @Bean
        ExistenciasProductosUseCase existencias(ProductoRepositoryPort repositorio, AlertasFavoritosPort alertas) {
            return new ExistenciasProductosService(repositorio, alertas);
        }

        @Bean
        ValoracionesProductoUseCase valoraciones(ProductoRepositoryPort repositorio) {
            return new ValoracionesProductoService(repositorio);
        }
    }

    @Autowired
    private ProductoRepositoryPort productoRepository;
    @Autowired
    private GestionProductosUseCase gestion;
    @Autowired
    private ListadoProductosUseCase listado;
    @Autowired
    private SupervisionProductosUseCase supervision;
    @Autowired
    private ConteoProductosUseCase conteo;
    @Autowired
    private CatalogoProductosUseCase catalogo;
    @Autowired
    private ExistenciasProductosUseCase existencias;
    @Autowired
    private ValoracionesProductoUseCase valoraciones;

    @BeforeEach
    void limpiarDobles() {
        reset(productoRepository);
    }

    private void comprobarQueElVendedorRechaza() {
        assertAll(
                () -> assertThrows(AccessDeniedException.class, () -> gestion.crear(null)),
                () -> assertThrows(AccessDeniedException.class, () -> gestion.consultarMiProducto(VENDEDOR, "p-1")),
                () -> assertThrows(AccessDeniedException.class, () -> gestion.modificarMiProducto(null)),
                () -> assertThrows(AccessDeniedException.class, () -> gestion.eliminarMiProducto(VENDEDOR, "p-1")),
                () -> assertThrows(AccessDeniedException.class, () -> listado.listarMisProductos(VENDEDOR, null)));
    }

    @Test
    @WithMockUser(username = "cliente@esibuy.test", roles = "CLIENTE")
    @DisplayName("HU31-CP28: un cliente no puede usar los casos de uso del vendedor")
    void unClienteNoUsaLosCasosDeUsoDelVendedor() {
        comprobarQueElVendedorRechaza();
    }

    @Test
    @WithMockUser(username = "admin@esibuy.test", roles = "ADMINISTRADOR")
    @DisplayName("HU31-CP28: un administrador no puede crear, modificar ni eliminar productos de un vendedor")
    void unAdministradorNoUsaLosCasosDeUsoDelVendedor() {
        comprobarQueElVendedorRechaza();
    }

    @Test
    @WithMockUser(username = VENDEDOR, roles = "VENDEDOR")
    @DisplayName("HU31-CP28: un vendedor no opera con el correo de otro vendedor y no se toca nada")
    void unVendedorNoOperaConElCorreoDeOtro() {
        CrearProductoCommand crear = mock(CrearProductoCommand.class);
        when(crear.emailVendedor()).thenReturn(OTRO_VENDEDOR);
        ModificarProductoCommand modificar = mock(ModificarProductoCommand.class);
        when(modificar.emailVendedor()).thenReturn(OTRO_VENDEDOR);

        assertAll(
                () -> assertThrows(AccessDeniedException.class, () -> gestion.crear(crear)),
                () -> assertThrows(AccessDeniedException.class, () -> gestion.consultarMiProducto(OTRO_VENDEDOR, "p-1")),
                () -> assertThrows(AccessDeniedException.class, () -> gestion.modificarMiProducto(modificar)),
                () -> assertThrows(AccessDeniedException.class, () -> gestion.eliminarMiProducto(OTRO_VENDEDOR, "p-1")),
                () -> assertThrows(AccessDeniedException.class, () -> listado.listarMisProductos(OTRO_VENDEDOR, null)));
        verifyNoInteractions(productoRepository);
    }

    @Test
    @WithMockUser(username = VENDEDOR, roles = "VENDEDOR")
    @DisplayName("HU31-CP28: un vendedor sí opera con su propio correo (un producto que no es suyo sigue siendo 404)")
    void unVendedorOperaConSuPropioCorreo() {
        assertThrows(ProductoNoEncontradoException.class, () -> gestion.eliminarMiProducto(VENDEDOR, "p-1"));
    }

    @Test
    @WithMockUser(username = VENDEDOR, roles = "VENDEDOR")
    @DisplayName("HU31-CP28: solo el administrador supervisa los productos de un vendedor y cuenta los productos por categoría")
    void soloElAdministradorSupervisa() {
        assertAll(
                () -> assertThrows(AccessDeniedException.class, () -> supervision.listarProductosDeVendedor("u-1", 1, 10)),
                () -> assertThrows(AccessDeniedException.class, () -> conteo.contarPorCategoria()));
    }

    @Test
    @WithMockUser(username = "admin@esibuy.test", roles = "ADMINISTRADOR")
    @DisplayName("HU31-CP28: el administrador sí cuenta los productos por categoría")
    void elAdministradorCuentaLosProductos() {
        assertDoesNotThrow(() -> conteo.contarPorCategoria());
    }

    @Test
    @WithMockUser(username = VENDEDOR, roles = "VENDEDOR")
    @DisplayName("HU31-CP28: un vendedor no usa el catálogo ni descuenta existencias, que son del flujo de compra del cliente")
    void unVendedorNoUsaElCatalogoNiDescuentaExistencias() {
        assertAll(
                () -> assertThrows(AccessDeniedException.class, () -> catalogo.buscarProductos(null, VENDEDOR)),                () -> assertThrows(AccessDeniedException.class, () -> catalogo.consultarComprable("p-1", false)),
                () -> assertThrows(AccessDeniedException.class, () -> existencias.descontar("p-1", 1)));
    }

    // Al cancelar un pedido de sus productos, el vendedor devuelve las unidades al stock (AB#529)
    @Test
    @WithMockUser(username = VENDEDOR, roles = "VENDEDOR")
    @DisplayName("HU529-CP31: un vendedor que cancela un pedido de sus productos repone el stock")
    void unVendedorReponeElStock() {
        assertDoesNotThrow(() -> existencias.reponer("p-1", 2));

        verify(productoRepository).reponerStock("p-1", 2);
    }

    @Test
    @WithMockUser(username = "admin@esibuy.test", roles = "ADMINISTRADOR")
    @DisplayName("HU529-CP31: un administrador no repone stock: solo lee los pedidos de los vendedores")
    void unAdministradorNoReponeElStock() {
        assertThrows(AccessDeniedException.class, () -> existencias.reponer("p-1", 2));
        verifyNoInteractions(productoRepository);
    }

    @Test
    @WithMockUser(username = CLIENTE, roles = "CLIENTE")
    @DisplayName("HU529-CP32: el cliente cuya compra falla deshace el descuento del stock")
    void unClienteDeshaceElDescuento() {
        assertDoesNotThrow(() -> existencias.deshacerDescuento("p-1", 2));

        verify(productoRepository).reponerStock("p-1", 2);
    }

    @Test
    @WithMockUser(username = VENDEDOR, roles = "VENDEDOR")
    @DisplayName("HU529-CP32: un vendedor no deshace descuentos de compras")
    void unVendedorNoDeshaceDescuentos() {
        assertThrows(AccessDeniedException.class, () -> existencias.deshacerDescuento("p-1", 2));
        verifyNoInteractions(productoRepository);
    }

    @Test
    @WithMockUser(username = "admin@esibuy.test", roles = "ADMINISTRADOR")
    @DisplayName("HU529-CP32: un administrador no deshace descuentos de compras")
    void unAdministradorNoDeshaceDescuentos() {
        assertThrows(AccessDeniedException.class, () -> existencias.deshacerDescuento("p-1", 2));
        verifyNoInteractions(productoRepository);
    }

    @Test
    @DisplayName("HU529-CP32: sin sesión no se deshace ningún descuento")
    void sinSesionNoSeDeshaceElDescuento() {
        assertThrows(AuthenticationCredentialsNotFoundException.class,
                () -> existencias.deshacerDescuento("p-1", 2));
        verifyNoInteractions(productoRepository);
    }

    @Test
    @DisplayName("HU529-CP31: sin sesión no se repone stock")
    void sinSesionNoSeReponeElStock() {
        assertThrows(AuthenticationCredentialsNotFoundException.class, () -> existencias.reponer("p-1", 2));
        verifyNoInteractions(productoRepository);
    }

    @Test
    @WithMockUser(username = "cliente@esibuy.test", roles = "CLIENTE")
    @DisplayName("HU31-CP28: un cliente sí usa el catálogo")
    void unClienteUsaElCatalogo() {
        assertDoesNotThrow(() -> catalogo.consultarComprable("p-1", false));
    }

    @Test
    @DisplayName("HU31-CP28: sin sesión se rechaza cualquier caso de uso de productos")
    void sinSesionSeRechazaTodo() {
        assertAll(
                () -> assertThrows(AuthenticationCredentialsNotFoundException.class,
                        () -> gestion.consultarMiProducto(VENDEDOR, "p-1")),
                () -> assertThrows(AuthenticationCredentialsNotFoundException.class,
                        () -> catalogo.consultarComprable("p-1", false)),
                () -> assertThrows(AuthenticationCredentialsNotFoundException.class, () -> conteo.contarPorCategoria()));
    }

    @Test
    @WithMockUser(username = "cliente@esibuy.test", roles = "CLIENTE")
    @DisplayName("HU14-CP16: un cliente consulta el resumen de un producto")
    void unClienteConsultaElResumen() {
        assertDoesNotThrow(() -> catalogo.consultarResumen("p-1", false));
    }

    @Test
    @WithMockUser(username = VENDEDOR, roles = "VENDEDOR")
    @DisplayName("HU14-CP16: un vendedor no consulta el resumen de un producto")
    void unVendedorNoConsultaElResumen() {
        assertThrows(AccessDeniedException.class, () -> catalogo.consultarResumen("p-1", false));
    }

    @Test
    @WithMockUser(username = "admin@esibuy.test", roles = "ADMINISTRADOR")
    @DisplayName("HU14-CP16: un administrador no consulta el resumen de un producto")
    void unAdministradorNoConsultaElResumen() {
        assertThrows(AccessDeniedException.class, () -> catalogo.consultarResumen("p-1", false));
    }

    @Test
    @DisplayName("HU14-CP16: sin sesión no se consulta el resumen de un producto")
    void sinSesionNoSeConsultaElResumen() {
        assertThrows(AuthenticationCredentialsNotFoundException.class,
                () -> catalogo.consultarResumen("p-1", false));
    }

    // La valoración del producto (HU13, T415) la actualiza el módulo de valoraciones mientras el cliente valora
    @Test
    @WithMockUser(username = "cliente@esibuy.test", roles = "CLIENTE")
    @DisplayName("HU13-CP27: al valorar, el cliente actualiza la media y el número de valoraciones del producto")
    void unClienteActualizaLaValoracionDelProducto() {
        valoraciones.actualizarValoracion("p-1", 4.5, 2);

        verify(productoRepository).actualizarValoracion("p-1", 4.5, 2);
    }

    @Test
    @WithMockUser(username = VENDEDOR, roles = "VENDEDOR")
    @DisplayName("HU13-CP27: un vendedor no puede cambiar la valoración de un producto")
    void unVendedorNoCambiaLaValoracion() {
        assertThrows(AccessDeniedException.class, () -> valoraciones.actualizarValoracion("p-1", 5.0, 1));
        verifyNoInteractions(productoRepository);
    }

    @Test
    @WithMockUser(username = "admin@esibuy.test", roles = "ADMINISTRADOR")
    @DisplayName("HU13-CP27: un administrador no puede cambiar la valoración de un producto")
    void unAdministradorNoCambiaLaValoracion() {
        assertThrows(AccessDeniedException.class, () -> valoraciones.actualizarValoracion("p-1", 5.0, 1));
        verifyNoInteractions(productoRepository);
    }

    @Test
    @DisplayName("HU13-CP27: sin sesión no se puede cambiar la valoración de un producto")
    void sinSesionNoSeCambiaLaValoracion() {
        assertThrows(AuthenticationCredentialsNotFoundException.class,
                () -> valoraciones.actualizarValoracion("p-1", 5.0, 1));
        verifyNoInteractions(productoRepository);
    }

    @Test
    @WithMockUser(username = "cliente@esibuy.test", roles = "CLIENTE")
    @DisplayName("HU16-CP10: un cliente no puede activar ni desactivar productos")
    void unClienteNoCambiaLaDisponibilidad() {
        assertThrows(AccessDeniedException.class,
                () -> gestion.cambiarDisponibilidadMiProducto(VENDEDOR, "p-1", false));
        verifyNoInteractions(productoRepository);
    }

    @Test
    @WithMockUser(username = "admin@esibuy.test", roles = "ADMINISTRADOR")
    @DisplayName("HU16-CP10: un administrador no puede activar ni desactivar los productos de un vendedor")
    void unAdministradorNoCambiaLaDisponibilidad() {
        assertThrows(AccessDeniedException.class,
                () -> gestion.cambiarDisponibilidadMiProducto(VENDEDOR, "p-1", false));
        verifyNoInteractions(productoRepository);
    }

    @Test
    @WithMockUser(username = VENDEDOR, roles = "VENDEDOR")
    @DisplayName("HU16-CP10: un vendedor no cambia la disponibilidad con el correo de otro vendedor y no se toca nada")
    void unVendedorNoCambiaLaDisponibilidadConElCorreoDeOtro() {
        assertThrows(AccessDeniedException.class,
                () -> gestion.cambiarDisponibilidadMiProducto(OTRO_VENDEDOR, "p-1", false));
        verifyNoInteractions(productoRepository);
    }

    @Test
    @WithMockUser(username = VENDEDOR, roles = "VENDEDOR")
    @DisplayName("HU16-CP10: un vendedor sí cambia la disponibilidad con su propio correo (un producto que no es suyo sigue siendo 404)")
    void unVendedorCambiaLaDisponibilidadConSuPropioCorreo() {
        assertThrows(ProductoNoEncontradoException.class,
                () -> gestion.cambiarDisponibilidadMiProducto(VENDEDOR, "p-1", false));
    }

    @Test
    @DisplayName("HU16-CP10: sin sesión no se puede activar ni desactivar un producto")
    void sinSesionNoSeCambiaLaDisponibilidad() {
        assertThrows(AuthenticationCredentialsNotFoundException.class,
                () -> gestion.cambiarDisponibilidadMiProducto(VENDEDOR, "p-1", false));
    }

    @Test
    @WithMockUser(username = VENDEDOR, roles = "VENDEDOR")
    @DisplayName("HU8-CP15: un vendedor no consulta el detalle de un producto del catálogo")
    void unVendedorNoConsultaElDetalle() {
        assertThrows(AccessDeniedException.class, () -> catalogo.consultarDetalle("p-1", VENDEDOR));
        verifyNoInteractions(productoRepository);
    }

    @Test
    @WithMockUser(username = "admin@esibuy.test", roles = "ADMINISTRADOR")
    @DisplayName("HU8-CP15: un administrador no consulta el detalle de un producto del catálogo")
    void unAdministradorNoConsultaElDetalle() {
        assertThrows(AccessDeniedException.class, () -> catalogo.consultarDetalle("p-1", "admin@esibuy.test"));
        verifyNoInteractions(productoRepository);
    }

    // Si no, un cliente estándar vería el precio con el descuento de un cliente premium pasando su correo
    @Test
    @WithMockUser(username = CLIENTE, roles = "CLIENTE")
    @DisplayName("HU8-CP15: un cliente no consulta el detalle con el correo de otro cliente y no se toca nada")
    void unClienteNoConsultaElDetalleConElCorreoDeOtro() {
        assertThrows(AccessDeniedException.class, () -> catalogo.consultarDetalle("p-1", "premium@esibuy.test"));
        verifyNoInteractions(productoRepository);
    }

    @Test
    @WithMockUser(username = CLIENTE, roles = "CLIENTE")
    @DisplayName("HU8-CP15: un cliente sí consulta el detalle con su propio correo (un producto que no existe sigue siendo 404)")
    void unClienteConsultaElDetalleConSuPropioCorreo() {
        assertThrows(ProductoNoEncontradoException.class, () -> catalogo.consultarDetalle("p-1", CLIENTE));
    }

    @Test
    @DisplayName("HU8-CP15: sin sesión no se consulta el detalle de un producto")
    void sinSesionNoSeConsultaElDetalle() {
        assertThrows(AuthenticationCredentialsNotFoundException.class,
                () -> catalogo.consultarDetalle("p-1", CLIENTE));
    }
}
