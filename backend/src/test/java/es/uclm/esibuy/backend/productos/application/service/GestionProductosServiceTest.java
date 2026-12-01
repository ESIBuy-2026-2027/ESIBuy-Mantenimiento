package es.uclm.esibuy.backend.productos.application.service;

import es.uclm.esibuy.backend.categorias.application.port.out.CategoriaRepositoryPort;
import es.uclm.esibuy.backend.categorias.domain.model.Categoria;
import es.uclm.esibuy.backend.categorias.domain.model.EstadoCategoria;
import es.uclm.esibuy.backend.productos.application.port.in.CrearProductoCommand;
import es.uclm.esibuy.backend.productos.application.port.in.ModificarProductoCommand;
import es.uclm.esibuy.backend.productos.application.port.out.AlertasFavoritosPort;
import es.uclm.esibuy.backend.productos.application.port.out.AnalisisImagenPort;
import es.uclm.esibuy.backend.productos.application.port.out.ProductoRepositoryPort;
import es.uclm.esibuy.backend.productos.application.port.out.ResultadoAnalisis;
import es.uclm.esibuy.backend.productos.application.port.out.UsuarioEnSesionPort;
import es.uclm.esibuy.backend.productos.domain.exception.ImagenNoSeguraException;
import es.uclm.esibuy.backend.categorias.domain.exception.CategoriaNoEncontradaException;
import es.uclm.esibuy.backend.productos.domain.exception.ProductoDuplicadoException;
import es.uclm.esibuy.backend.productos.domain.exception.ProductoInvalidoException;
import es.uclm.esibuy.backend.productos.domain.exception.ProductoNoEncontradoException;
import es.uclm.esibuy.backend.productos.domain.exception.StockCambiadoException;
import es.uclm.esibuy.backend.productos.domain.model.DatosProducto;
import es.uclm.esibuy.backend.productos.domain.model.Descuento;
import es.uclm.esibuy.backend.productos.domain.model.Producto;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyBoolean;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

// Alta (HU31, T204), consulta (HU33, T349), modificación (HU34, T343) eliminación (HU35, T346) y activación y desactivación (HU16, T284 y T285) de los productos propios del vendedor. El repositorio y el puerto hacia usuarios son dobles de
// prueba (Mockito): se prueba el caso de uso sin MongoDB ni Spring. El antivirus de las imágenes (HU31, T397) también
// es un doble: por defecto da la imagen por segura.
// PENDIENTE DE CONFIRMAR CON EL EQUIPO: casos HU31-CP13 a CP16, propuestos a partir del contrato del frontend, y
// HU31-CP32, CP33 y HU34-CP19, propuestos.
@ExtendWith(MockitoExtension.class)
class GestionProductosServiceTest {

    private static final String CORREO = "vendedor@esibuy.test";

    @Mock
    private ProductoRepositoryPort productoRepository;

    @Mock
    private CategoriaRepositoryPort categoriaRepository;

    @Mock
    private UsuarioEnSesionPort usuarioEnSesion;

    @Mock
    private AnalisisImagenPort analisisImagen;

    @Mock
    private AlertasFavoritosPort alertas;

    private GestionProductosService servicio;

    @BeforeEach
    void preparar() {
        servicio = new GestionProductosService(productoRepository, categoriaRepository, usuarioEnSesion, analisisImagen,
                alertas);
        lenient().when(categoriaRepository.buscarPorId(any())).thenAnswer(invocacion -> Optional.of(
                new Categoria(invocacion.getArgument(0), "Categoría", "", EstadoCategoria.ACTIVA)));
        // Por defecto el antivirus da la imagen por buena: los tests que no tratan del
        // análisis no dependen de él
        lenient().when(analisisImagen.analizar(any())).thenReturn(ResultadoAnalisis.SEGURA);
    }

    @Test
    @DisplayName("HU31-CP13: crea el producto con el vendedor de la sesión y lo guarda")
    void creaElProductoConElVendedorDeLaSesion() {
        when(usuarioEnSesion.idPorCorreo(CORREO)).thenReturn("v-1");
        when(productoRepository.guardar(any(Producto.class))).thenAnswer(invocacion -> invocacion.getArgument(0));

        servicio.crear(comando(new BigDecimal("89.50"), 12, "cat-1"));

        ArgumentCaptor<Producto> captor = ArgumentCaptor.forClass(Producto.class);
        verify(productoRepository).guardar(captor.capture());
        Producto guardado = captor.getValue();
        assertNull(guardado.getId());
        assertEquals("v-1", guardado.getVendedorId());
        assertEquals("Teclado mecánico", guardado.getNombre());
        assertEquals("Con cable", guardado.getDescripcion());
        assertEquals(new BigDecimal("89.50"), guardado.getPrecio());
        assertEquals(12, guardado.getStock());
        assertEquals("cat-1", guardado.getCategoriaId());
        assertTrue(guardado.isDisponible());
        assertEquals(new Descuento(true, new BigDecimal("10")), guardado.getDescuento());
        assertEquals(Descuento.sinDescuento(), guardado.getDescuentoPremium());
    }

    @Test
    @DisplayName("HU31-CP14: devuelve el producto guardado, con el id que le ha asignado la base de datos")
    void devuelveElProductoGuardadoConSuId() {
        Producto conId = producto("p-9", "v-1");
        when(usuarioEnSesion.idPorCorreo(CORREO)).thenReturn("v-1");
        when(productoRepository.guardar(any(Producto.class))).thenReturn(conId);

        Producto resultado = servicio.crear(comando(new BigDecimal("89.50"), 12, "cat-1"));

        assertSame(conId, resultado);
    }

    @Test
    @DisplayName("HU31-CP15: unos datos que incumplen las reglas del producto se rechazan y no se guarda nada")
    void rechazaDatosInvalidosYNoGuardaNada() {
        lenient().when(usuarioEnSesion.idPorCorreo(CORREO)).thenReturn("v-1");

        assertThrows(ProductoInvalidoException.class,
                () -> servicio.crear(comando(BigDecimal.ZERO, 12, "cat-1")));
        assertThrows(ProductoInvalidoException.class,
                () -> servicio.crear(comando(new BigDecimal("89.50"), -1, "cat-1")));
        assertThrows(ProductoInvalidoException.class,
                () -> servicio.crear(comando(new BigDecimal("89.50"), 12, " ")));

        verify(productoRepository, never()).guardar(any());
    }

    @Test
    @DisplayName("VEN-08: rechaza una categoría inexistente y no guarda el producto")
    void rechazaUnaCategoriaInexistente() {
        when(usuarioEnSesion.idPorCorreo(CORREO)).thenReturn("v-1");
        when(categoriaRepository.buscarPorId("cat-inexistente")).thenReturn(Optional.empty());

        assertThrows(CategoriaNoEncontradaException.class,
                () -> servicio.crear(comando(new BigDecimal("89"), 12, "cat-inexistente")));

        verify(productoRepository, never()).guardar(any());
    }

    @Test
    @DisplayName("VEN-08: rechaza una categoría inactiva y no guarda el producto")
    void rechazaUnaCategoriaInactiva() {
        when(usuarioEnSesion.idPorCorreo(CORREO)).thenReturn("v-1");
        when(categoriaRepository.buscarPorId("cat-inactiva")).thenReturn(Optional.of(
                new Categoria("cat-inactiva", "Categoría", "", EstadoCategoria.INACTIVA)));

        assertThrows(CategoriaNoEncontradaException.class,
                () -> servicio.crear(comando(new BigDecimal("89"), 12, "cat-inactiva")));

        verify(productoRepository, never()).guardar(any());
    }

    @Test
    @DisplayName("HU31-CP16: un vendedor no puede tener dos productos con el mismo nombre y no se guarda el segundo")
    void rechazaUnNombreRepetidoDelMismoVendedor() {
        when(usuarioEnSesion.idPorCorreo(CORREO)).thenReturn("v-1");
        when(productoRepository.existePorVendedorYNombre("v-1", "Teclado mecánico")).thenReturn(true);

        assertThrows(ProductoDuplicadoException.class,
                () -> servicio.crear(comando(new BigDecimal("89.50"), 12, "cat-1")));

        verify(productoRepository, never()).guardar(any());
    }

    @Test
    @DisplayName("HU31-CP32: un producto con una imagen que el antivirus marca como maliciosa se rechaza y no se guarda")
    void rechazaUnaImagenMaliciosaYNoGuardaNada() {
        lenient().when(usuarioEnSesion.idPorCorreo(CORREO)).thenReturn("v-1");
        when(analisisImagen.analizar("https://esibuy.test/teclado.png")).thenReturn(ResultadoAnalisis.MALICIOSA);

        CrearProductoCommand comando = comando(new BigDecimal("89.50"), 12, "cat-1");
        assertThrows(ImagenNoSeguraException.class, () -> servicio.crear(comando));

        verify(productoRepository, never()).guardar(any());
    }

    @Test
    @DisplayName("HU31-CP33: si el antivirus no da resultado, el producto se guarda sin imagen")
    void sinResultadoDelAntivirusSeGuardaSinImagen() {
        when(usuarioEnSesion.idPorCorreo(CORREO)).thenReturn("v-1");
        when(analisisImagen.analizar("https://esibuy.test/teclado.png")).thenReturn(ResultadoAnalisis.SIN_RESULTADO);
        when(productoRepository.guardar(any(Producto.class))).thenAnswer(invocacion -> invocacion.getArgument(0));

        servicio.crear(comando(new BigDecimal("89.50"), 12, "cat-1"));

        assertEquals("", productoGuardado().getImagen());
    }

    @Test
    @DisplayName("HU31-CP33: si el antivirus da la imagen por segura, el producto se guarda con ella")
    void unaImagenSeguraSeGuardaConElProducto() {
        when(usuarioEnSesion.idPorCorreo(CORREO)).thenReturn("v-1");
        when(analisisImagen.analizar("https://esibuy.test/teclado.png")).thenReturn(ResultadoAnalisis.SEGURA);
        when(productoRepository.guardar(any(Producto.class))).thenAnswer(invocacion -> invocacion.getArgument(0));

        servicio.crear(comando(new BigDecimal("89.50"), 12, "cat-1"));

        assertEquals("https://esibuy.test/teclado.png", productoGuardado().getImagen());
    }

    @Test
    @DisplayName("HU31-CP33: un producto sin imagen no se envía al antivirus")
    void unProductoSinImagenNoSeAnaliza() {
        when(usuarioEnSesion.idPorCorreo(CORREO)).thenReturn("v-1");
        when(productoRepository.guardar(any(Producto.class))).thenAnswer(invocacion -> invocacion.getArgument(0));

        servicio.crear(new CrearProductoCommand(CORREO, "Teclado mecánico", "Con cable", new BigDecimal("89.50"),
                12, "cat-1", null, true, Descuento.sinDescuento(), Descuento.sinDescuento()));

        verify(analisisImagen, never()).analizar(any());
        assertEquals("", productoGuardado().getImagen());
    }

    @Test
    @DisplayName("HU33-CP01: devuelve el producto si pertenece al vendedor de la sesión")
    void devuelveElProductoSiEsDelVendedorDeLaSesion() {
        Producto propio = producto("p-9", "v-1");
        when(usuarioEnSesion.idPorCorreo(CORREO)).thenReturn("v-1");
        when(productoRepository.buscarPorId("p-9")).thenReturn(Optional.of(propio));

        Producto resultado = servicio.consultarMiProducto(CORREO, "p-9");

        assertSame(propio, resultado);
    }

    @Test
    @DisplayName("HU33-CP02: un producto que no existe no se encuentra")
    void unProductoQueNoExisteNoSeEncuentra() {
        when(usuarioEnSesion.idPorCorreo(CORREO)).thenReturn("v-1");
        when(productoRepository.buscarPorId("p-404")).thenReturn(Optional.empty());

        assertThrows(ProductoNoEncontradoException.class, () -> servicio.consultarMiProducto(CORREO, "p-404"));
    }

    @Test
    @DisplayName("HU33-CP03: un producto de otro vendedor no se encuentra, para no revelar que existe")
    void unProductoDeOtroVendedorNoSeEncuentra() {
        when(usuarioEnSesion.idPorCorreo(CORREO)).thenReturn("v-1");
        when(productoRepository.buscarPorId("p-9")).thenReturn(Optional.of(producto("p-9", "v-2")));

        assertThrows(ProductoNoEncontradoException.class, () -> servicio.consultarMiProducto(CORREO, "p-9"));
    }

    @Test
    @DisplayName("HU34-CP01: guarda los cambios del producto, con el mismo id y el mismo vendedor, y devuelve el guardado")
    void guardaLosCambiosConElMismoIdYVendedor() {
        when(usuarioEnSesion.idPorCorreo(CORREO)).thenReturn("v-1");
        when(productoRepository.buscarPorId("p-9")).thenReturn(Optional.of(producto("p-9", "v-1")));
        when(productoRepository.guardar(any(Producto.class))).thenAnswer(invocacion -> invocacion.getArgument(0));

        Producto resultado = servicio.modificarMiProducto(
                modificacion("p-9", "Teclado mecánico RGB", new BigDecimal("99.90")));

        ArgumentCaptor<Producto> captor = ArgumentCaptor.forClass(Producto.class);
        verify(productoRepository).guardar(captor.capture());
        Producto guardado = captor.getValue();
        assertSame(guardado, resultado);
        assertEquals("p-9", guardado.getId());
        assertEquals("v-1", guardado.getVendedorId());
        assertEquals("Teclado mecánico RGB", guardado.getNombre());
        assertEquals("Inalámbrico", guardado.getDescripcion());
        assertEquals(new BigDecimal("99.90"), guardado.getPrecio());
        assertEquals(5, guardado.getStock());
        assertEquals("cat-2", guardado.getCategoriaId());
        assertEquals("https://esibuy.test/rgb.png", guardado.getImagen());
        assertFalse(guardado.isDisponible());
        assertEquals(new Descuento(true, new BigDecimal("20")), guardado.getDescuento());
        assertEquals(new Descuento(true, new BigDecimal("25")), guardado.getDescuentoPremium());
    }

    @Test
    @DisplayName("HU34-CP02: se aplican las mismas validaciones que en el alta y unos datos inválidos no se guardan")
    void rechazaUnaModificacionConDatosInvalidos() {
        when(usuarioEnSesion.idPorCorreo(CORREO)).thenReturn("v-1");
        when(productoRepository.buscarPorId("p-9")).thenReturn(Optional.of(producto("p-9", "v-1")));

        assertThrows(ProductoInvalidoException.class,
                () -> servicio.modificarMiProducto(modificacion("p-9", "Teclado mecánico RGB", BigDecimal.ZERO)));
        assertThrows(ProductoInvalidoException.class,
                () -> servicio.modificarMiProducto(modificacion("p-9", " ", new BigDecimal("99.90"))));

        verify(productoRepository, never()).guardar(any());
    }

    @Test
    @DisplayName("HU34-CP03: no se puede cambiar el nombre por el de otro producto del vendedor y no se guarda nada")
    void rechazaCambiarElNombrePorUnoRepetido() {
        when(usuarioEnSesion.idPorCorreo(CORREO)).thenReturn("v-1");
        when(productoRepository.buscarPorId("p-9")).thenReturn(Optional.of(producto("p-9", "v-1")));
        when(productoRepository.existePorVendedorYNombre("v-1", "Ratón inalámbrico")).thenReturn(true);

        assertThrows(ProductoDuplicadoException.class,
                () -> servicio.modificarMiProducto(modificacion("p-9", "Ratón inalámbrico", new BigDecimal("99.90"))));

        verify(productoRepository, never()).guardar(any());
    }

    @ParameterizedTest
    @ValueSource(strings = { "Teclado mecánico", "TECLADO MECÁNICO" })
    @DisplayName("HU34-CP04: conservar el nombre del producto, aunque cambien las mayúsculas, no es un nombre repetido")
    void conservarElNombreNoEsUnNombreRepetido(String nombre) {
        when(usuarioEnSesion.idPorCorreo(CORREO)).thenReturn("v-1");
        when(productoRepository.buscarPorId("p-9")).thenReturn(Optional.of(producto("p-9", "v-1")));
        // El propio producto ya tiene ese nombre: la consulta al repositorio lo
        // encontraría a él.
        lenient().when(productoRepository.existePorVendedorYNombre("v-1", nombre)).thenReturn(true);
        when(productoRepository.guardar(any(Producto.class))).thenAnswer(invocacion -> invocacion.getArgument(0));

        Producto resultado = servicio.modificarMiProducto(modificacion("p-9", nombre, new BigDecimal("99.90")));

        assertEquals(nombre, resultado.getNombre());
    }

    @Test
    @DisplayName("HU34-CP05: un producto que no existe no se puede modificar y no se guarda nada")
    void unProductoQueNoExisteNoSeModifica() {
        when(usuarioEnSesion.idPorCorreo(CORREO)).thenReturn("v-1");
        when(productoRepository.buscarPorId("p-404")).thenReturn(Optional.empty());

        assertThrows(ProductoNoEncontradoException.class,
                () -> servicio
                        .modificarMiProducto(modificacion("p-404", "Teclado mecánico RGB", new BigDecimal("99.90"))));

        verify(productoRepository, never()).guardar(any());
    }

    @Test
    @DisplayName("HU34-CP05: un vendedor no puede modificar un producto de otro vendedor y no se guarda nada")
    void unProductoDeOtroVendedorNoSeModifica() {
        when(usuarioEnSesion.idPorCorreo(CORREO)).thenReturn("v-1");
        when(productoRepository.buscarPorId("p-9")).thenReturn(Optional.of(producto("p-9", "v-2")));

        assertThrows(ProductoNoEncontradoException.class,
                () -> servicio
                        .modificarMiProducto(modificacion("p-9", "Teclado mecánico RGB", new BigDecimal("99.90"))));

        verify(productoRepository, never()).guardar(any());
    }

    @Test
    @DisplayName("HU34-CP19: cambiar la imagen por una que el antivirus marca como maliciosa se rechaza y no se guarda")
    void cambiarAUnaImagenMaliciosaSeRechaza() {
        when(usuarioEnSesion.idPorCorreo(CORREO)).thenReturn("v-1");
        when(productoRepository.buscarPorId("p-9")).thenReturn(Optional.of(producto("p-9", "v-1")));
        when(analisisImagen.analizar("https://esibuy.test/rgb.png")).thenReturn(ResultadoAnalisis.MALICIOSA);

        ModificarProductoCommand cambios = modificacion("p-9", "Teclado mecánico", new BigDecimal("99.90"));
        assertThrows(ImagenNoSeguraException.class, () -> servicio.modificarMiProducto(cambios));

        verify(productoRepository, never()).guardar(any());
    }

    @Test
    @DisplayName("HU34-CP19: si al cambiar la imagen el antivirus no da resultado, el producto se guarda sin imagen")
    void cambiarLaImagenSinResultadoSeGuardaSinImagen() {
        when(usuarioEnSesion.idPorCorreo(CORREO)).thenReturn("v-1");
        when(productoRepository.buscarPorId("p-9")).thenReturn(Optional.of(producto("p-9", "v-1")));
        when(analisisImagen.analizar("https://esibuy.test/rgb.png")).thenReturn(ResultadoAnalisis.SIN_RESULTADO);
        when(productoRepository.guardar(any(Producto.class))).thenAnswer(invocacion -> invocacion.getArgument(0));

        servicio.modificarMiProducto(modificacion("p-9", "Teclado mecánico", new BigDecimal("99.90")));

        assertEquals("", productoGuardado().getImagen());
    }

    @Test
    @DisplayName("HU34-CP19: si la imagen no cambia no se vuelve a analizar y se conserva")
    void siLaImagenNoCambiaNoSeVuelveAAnalizar() {
        DatosProducto datos = new DatosProducto(
                new DatosProducto.DatosBasicos(
                        "v-1",
                        "Teclado mecánico",
                        "Con cable",
                        new BigDecimal("89.50"),
                        12,
                        "cat-1",
                        "https://esibuy.test/rgb.png"),
                new DatosProducto.Configuracion(
                        true,
                        Descuento.sinDescuento(),
                        Descuento.sinDescuento()),
                new DatosProducto.Valoraciones(null, 0));

        Producto conImagen = new Producto("p-9", datos);
        when(usuarioEnSesion.idPorCorreo(CORREO)).thenReturn("v-1");
        when(productoRepository.buscarPorId("p-9")).thenReturn(Optional.of(conImagen));
        when(productoRepository.guardar(any(Producto.class))).thenAnswer(invocacion -> invocacion.getArgument(0));

        servicio.modificarMiProducto(modificacion("p-9", "Teclado mecánico", new BigDecimal("99.90")));

        verify(analisisImagen, never()).analizar(any());
        assertEquals("https://esibuy.test/rgb.png", productoGuardado().getImagen());
    }

    @Test
    @DisplayName("HU35-CP01: el vendedor elimina un producto suyo")
    void elVendedorEliminaSuProducto() {
        when(usuarioEnSesion.idPorCorreo(CORREO)).thenReturn("v-1");
        when(productoRepository.buscarPorId("p-9")).thenReturn(Optional.of(producto("p-9", "v-1")));

        servicio.eliminarMiProducto(CORREO, "p-9");

        verify(productoRepository).eliminar("p-9");
    }

    @Test
    @DisplayName("HU35-CP02: un producto que no existe no se puede eliminar y no se borra nada")
    void unProductoQueNoExisteNoSeElimina() {
        when(usuarioEnSesion.idPorCorreo(CORREO)).thenReturn("v-1");
        when(productoRepository.buscarPorId("p-404")).thenReturn(Optional.empty());

        assertThrows(ProductoNoEncontradoException.class, () -> servicio.eliminarMiProducto(CORREO, "p-404"));

        verify(productoRepository, never()).eliminar(any());
    }

    @Test
    @DisplayName("HU35-CP02: un vendedor no puede eliminar un producto de otro vendedor y no se borra nada")
    void unProductoDeOtroVendedorNoSeElimina() {
        when(usuarioEnSesion.idPorCorreo(CORREO)).thenReturn("v-1");
        when(productoRepository.buscarPorId("p-9")).thenReturn(Optional.of(producto("p-9", "v-2")));

        assertThrows(ProductoNoEncontradoException.class, () -> servicio.eliminarMiProducto(CORREO, "p-9"));

        verify(productoRepository, never()).eliminar(any());
    }

    @Test
    @DisplayName("HU16-CP07: el vendedor desactiva un producto suyo y el resto de sus datos no cambia")
    void elVendedorDesactivaSuProducto() {
        Producto actual = producto("p-9", "v-1");
        when(usuarioEnSesion.idPorCorreo(CORREO)).thenReturn("v-1");
        when(productoRepository.buscarPorId("p-9")).thenReturn(Optional.of(actual));
        when(productoRepository.cambiarDisponibilidad("p-9", false)).thenReturn(Optional.of(actual));

        Producto guardado = servicio.cambiarDisponibilidadMiProducto(CORREO, "p-9", false);

        verify(productoRepository).cambiarDisponibilidad("p-9", false);
        assertFalse(guardado.isDisponible());
        assertEquals("p-9", guardado.getId());
        assertEquals("v-1", guardado.getVendedorId());
        assertEquals(actual.getNombre(), guardado.getNombre());
        assertEquals(actual.getDescripcion(), guardado.getDescripcion());
        assertEquals(actual.getPrecio(), guardado.getPrecio());
        assertEquals(actual.getStock(), guardado.getStock());
        assertEquals(actual.getCategoriaId(), guardado.getCategoriaId());
        assertEquals(actual.getImagen(), guardado.getImagen());
        assertEquals(actual.getDescuento(), guardado.getDescuento());
        assertEquals(actual.getDescuentoPremium(), guardado.getDescuentoPremium());
    }

    @Test
    @DisplayName("HU16-CP08: el vendedor activa un producto suyo que no estaba disponible")
    void elVendedorActivaSuProducto() {
        Producto noDisponible = producto("p-9", "v-1").conDisponibilidad(false);
        when(usuarioEnSesion.idPorCorreo(CORREO)).thenReturn("v-1");
        when(productoRepository.buscarPorId("p-9")).thenReturn(Optional.of(noDisponible));
        when(productoRepository.cambiarDisponibilidad("p-9", true)).thenReturn(Optional.of(noDisponible));

        Producto devuelto = servicio.cambiarDisponibilidadMiProducto(CORREO, "p-9", true);

        verify(productoRepository).cambiarDisponibilidad("p-9", true);
        assertTrue(devuelto.isDisponible());
        assertEquals("p-9", devuelto.getId());
    }

    @Test
    @DisplayName("HU16-CP09: un producto que no existe no se puede activar ni desactivar y no se guarda nada")
    void unProductoQueNoExisteNoCambiaDeDisponibilidad() {
        when(usuarioEnSesion.idPorCorreo(CORREO)).thenReturn("v-1");
        when(productoRepository.buscarPorId("p-404")).thenReturn(Optional.empty());

        assertThrows(ProductoNoEncontradoException.class,
                () -> servicio.cambiarDisponibilidadMiProducto(CORREO, "p-404", false));

        verify(productoRepository, never()).cambiarDisponibilidad(any(), anyBoolean());
    }

    @Test
    @DisplayName("HU16-CP09: un vendedor no puede activar ni desactivar un producto de otro vendedor y no se guarda nada")
    void unProductoDeOtroVendedorNoCambiaDeDisponibilidad() {
        when(usuarioEnSesion.idPorCorreo(CORREO)).thenReturn("v-1");
        when(productoRepository.buscarPorId("p-9")).thenReturn(Optional.of(producto("p-9", "v-2")));

        assertThrows(ProductoNoEncontradoException.class,
                () -> servicio.cambiarDisponibilidadMiProducto(CORREO, "p-9", false));

        verify(productoRepository, never()).cambiarDisponibilidad(any(), anyBoolean());
    }

    @Test
    @DisplayName("HU529-CP22: al modificar su producto se avisa a las alertas con el producto como estaba y como queda guardado")
    void modificarAvisaALasAlertas() {
        Producto actual = producto("p-9", "v-1");
        when(usuarioEnSesion.idPorCorreo(CORREO)).thenReturn("v-1");
        when(productoRepository.buscarPorId("p-9")).thenReturn(Optional.of(actual));
        when(productoRepository.guardar(any(Producto.class))).thenAnswer(invocacion -> invocacion.getArgument(0));

        Producto guardado = servicio.modificarMiProducto(
                modificacion("p-9", "Teclado mecánico", new BigDecimal("79.90")));

        verify(alertas).notificarCambio(actual, guardado);
    }

    @Test
    @DisplayName("HU529-CP22: al activar o desactivar su producto se avisa a las alertas con el producto como estaba y como queda")
    void cambiarDisponibilidadAvisaALasAlertas() {
        Producto noDisponible = producto("p-9", "v-1").conDisponibilidad(false);
        when(usuarioEnSesion.idPorCorreo(CORREO)).thenReturn("v-1");
        when(productoRepository.buscarPorId("p-9")).thenReturn(Optional.of(noDisponible));
        when(productoRepository.cambiarDisponibilidad("p-9", true)).thenReturn(Optional.of(noDisponible));

        Producto guardado = servicio.cambiarDisponibilidadMiProducto(CORREO, "p-9", true);

        verify(alertas).notificarCambio(noDisponible, guardado);
    }

    // B3: guardar el producto entero escribía el stock leído antes y deshacía una compra hecha entre medias
    @Test
    @DisplayName("HU529-CP33: activar o desactivar solo cambia la disponibilidad: no guarda el producto entero ni pisa su stock")
    void cambiarDisponibilidadNoGuardaElProductoEntero() {
        Producto actual = producto("p-9", "v-1");
        when(usuarioEnSesion.idPorCorreo(CORREO)).thenReturn("v-1");
        when(productoRepository.buscarPorId("p-9")).thenReturn(Optional.of(actual));
        when(productoRepository.cambiarDisponibilidad("p-9", false)).thenReturn(Optional.of(actual));

        servicio.cambiarDisponibilidadMiProducto(CORREO, "p-9", false);

        verify(productoRepository, never()).guardar(any());
    }

    // Doble clic en «Activar»: las dos peticiones leen el producto inactivo, pero solo una lo cambia de verdad
    @Test
    @DisplayName("HU529-CP33: si otra activación se ha adelantado, las alertas se calculan con el producto ya activo y no se repiten")
    void unaActivacionAdelantadaNoRepiteLasAlertas() {
        Producto leidoInactivo = producto("p-9", "v-1").conDisponibilidad(false);
        Producto yaActivo = producto("p-9", "v-1");
        when(usuarioEnSesion.idPorCorreo(CORREO)).thenReturn("v-1");
        when(productoRepository.buscarPorId("p-9")).thenReturn(Optional.of(leidoInactivo));
        when(productoRepository.cambiarDisponibilidad("p-9", true)).thenReturn(Optional.of(yaActivo));

        Producto devuelto = servicio.cambiarDisponibilidadMiProducto(CORREO, "p-9", true);

        verify(alertas).notificarCambio(yaActivo, devuelto);
        verify(alertas, never()).notificarActivacion(any());
    }

    @Test
    @DisplayName("HU529-CP33: si el producto se elimina mientras se activa, no se encuentra y no se avisa a las alertas")
    void unProductoEliminadoEntreMediasNoAvisa() {
        when(usuarioEnSesion.idPorCorreo(CORREO)).thenReturn("v-1");
        when(productoRepository.buscarPorId("p-9")).thenReturn(Optional.of(producto("p-9", "v-1")));
        when(productoRepository.cambiarDisponibilidad("p-9", true)).thenReturn(Optional.empty());

        assertThrows(ProductoNoEncontradoException.class,
                () -> servicio.cambiarDisponibilidadMiProducto(CORREO, "p-9", true));

        verify(alertas, never()).notificarCambio(any(), any());
        verify(alertas, never()).notificarActivacion(any());
    }

    @Test
    @DisplayName("HU529-CP22: si el cambio no se guarda (p. ej. un producto de otro vendedor), no se avisa a las alertas")
    void sinGuardarNoSeAvisaALasAlertas() {
        when(usuarioEnSesion.idPorCorreo(CORREO)).thenReturn("v-1");
        when(productoRepository.buscarPorId("p-9")).thenReturn(Optional.of(producto("p-9", "v-2")));

        assertThrows(ProductoNoEncontradoException.class,
                () -> servicio.cambiarDisponibilidadMiProducto(CORREO, "p-9", true));
        assertThrows(ProductoNoEncontradoException.class,
                () -> servicio.modificarMiProducto(modificacion("p-9", "Teclado", new BigDecimal("79.90"))));

        verify(alertas, never()).notificarCambio(any(), any());
    }

    // Alertas de producto nuevo (AB#530): se avisa cada vez que el producto se activa, al crearlo activo o después.
    // PENDIENTE DE CONFIRMAR CON EL EQUIPO: casos HU530-CP13 a CP15, propuestos.
    @Test
    @DisplayName("HU530-CP13: crear un producto activo avisa a las alertas de producto nuevo con el producto guardado")
    void crearUnProductoActivoAvisaDeProductoNuevo() {
        Producto conId = producto("p-9", "v-1");
        when(usuarioEnSesion.idPorCorreo(CORREO)).thenReturn("v-1");
        when(productoRepository.guardar(any(Producto.class))).thenReturn(conId);

        servicio.crear(alta(true));

        verify(alertas).notificarActivacion(conId);
    }

    @Test
    @DisplayName("HU530-CP13: crear un producto inactivo no avisa de producto nuevo")
    void crearUnProductoInactivoNoAvisa() {
        when(usuarioEnSesion.idPorCorreo(CORREO)).thenReturn("v-1");
        when(productoRepository.guardar(any(Producto.class))).thenAnswer(invocacion -> invocacion.getArgument(0));

        servicio.crear(alta(false));

        verify(alertas, never()).notificarActivacion(any());
    }

    @Test
    @DisplayName("HU530-CP13: si el alta no se guarda (p. ej. un nombre repetido), no se avisa de producto nuevo")
    void unAltaRechazadaNoAvisa() {
        when(usuarioEnSesion.idPorCorreo(CORREO)).thenReturn("v-1");
        when(productoRepository.existePorVendedorYNombre("v-1", "Teclado mecánico")).thenReturn(true);

        assertThrows(ProductoDuplicadoException.class, () -> servicio.crear(alta(true)));

        verify(alertas, never()).notificarActivacion(any());
    }

    @Test
    @DisplayName("HU530-CP14: activar un producto que estaba inactivo avisa de producto nuevo, aunque no se acabe de crear")
    void activarUnProductoInactivoAvisaDeProductoNuevo() {
        Producto inactivo = producto("p-9", "v-1").conDisponibilidad(false);
        when(usuarioEnSesion.idPorCorreo(CORREO)).thenReturn("v-1");
        when(productoRepository.buscarPorId("p-9")).thenReturn(Optional.of(inactivo));
        when(productoRepository.cambiarDisponibilidad("p-9", true)).thenReturn(Optional.of(inactivo));

        Producto guardado = servicio.cambiarDisponibilidadMiProducto(CORREO, "p-9", true);

        verify(alertas).notificarActivacion(guardado);
    }

    @Test
    @DisplayName("HU530-CP14: desactivar un producto o activar uno que ya estaba activo no avisa de producto nuevo")
    void desactivarOActivarUnoYaActivoNoAvisa() {
        when(usuarioEnSesion.idPorCorreo(CORREO)).thenReturn("v-1");
        when(productoRepository.buscarPorId("p-9")).thenReturn(Optional.of(producto("p-9", "v-1")));
        when(productoRepository.cambiarDisponibilidad(eq("p-9"), anyBoolean()))
                .thenReturn(Optional.of(producto("p-9", "v-1")));

        servicio.cambiarDisponibilidadMiProducto(CORREO, "p-9", true);
        servicio.cambiarDisponibilidadMiProducto(CORREO, "p-9", false);

        verify(alertas, never()).notificarActivacion(any());
    }

    @Test
    @DisplayName("HU530-CP15: editar un producto activo (cambiarle el precio o la categoría) no avisa de producto nuevo")
    void editarUnProductoActivoNoAvisaDeProductoNuevo() {
        when(usuarioEnSesion.idPorCorreo(CORREO)).thenReturn("v-1");
        when(productoRepository.buscarPorId("p-9")).thenReturn(Optional.of(producto("p-9", "v-1")));
        when(productoRepository.guardar(any(Producto.class))).thenAnswer(invocacion -> invocacion.getArgument(0));

        Producto guardado = servicio.modificarMiProducto(edicion(true));

        assertEquals("cat-2", guardado.getCategoriaId());
        assertEquals(new BigDecimal("59.90"), guardado.getPrecio());
        verify(alertas, never()).notificarActivacion(any());
    }

    // Decisión del equipo: el vendedor abrió el formulario con 12 unidades; si al guardar hay otras (p. ej. se ha
    // vendido alguna), no se guarda, para no recuperar stock ya vendido
    @Test
    @DisplayName("HU34-CP21: si el stock ya no es el que vio el vendedor, no se guarda nada ni se avisa a las alertas")
    void siElStockHaCambiadoNoSeGuarda() {
        when(usuarioEnSesion.idPorCorreo(CORREO)).thenReturn("v-1");
        when(productoRepository.buscarPorId("p-9")).thenReturn(Optional.of(producto("p-9", "v-1")));

        assertThrows(StockCambiadoException.class,
                () -> servicio.modificarMiProducto(edicionConStockEsperado(true, 15)));

        verify(productoRepository, never()).guardar(any());
        verify(productoRepository, never()).modificarSiStockEs(any(), anyInt());
        verifyNoInteractions(alertas);
    }

    @Test
    @DisplayName("HU34-CP21: con el stock esperado, se guarda con la condición del stock en la misma operación")
    void conElStockEsperadoSeGuardaConLaCondicion() {
        when(usuarioEnSesion.idPorCorreo(CORREO)).thenReturn("v-1");
        when(productoRepository.buscarPorId("p-9")).thenReturn(Optional.of(producto("p-9", "v-1")));
        when(productoRepository.modificarSiStockEs(any(Producto.class), eq(12)))
                .thenAnswer(invocacion -> Optional.of(invocacion.getArgument(0)));

        Producto guardado = servicio.modificarMiProducto(edicionConStockEsperado(true, 12));

        assertEquals(new BigDecimal("59.90"), guardado.getPrecio());
        verify(productoRepository, never()).guardar(any());
        verify(alertas).notificarCambio(any(), eq(guardado));
    }

    @Test
    @DisplayName("HU34-CP21: si una compra cambia el stock entre la lectura y el guardado, no se guarda ni se avisa a las alertas")
    void siUnaCompraCambiaElStockAlGuardarNoSeGuarda() {
        when(usuarioEnSesion.idPorCorreo(CORREO)).thenReturn("v-1");
        when(productoRepository.buscarPorId("p-9")).thenReturn(Optional.of(producto("p-9", "v-1")));
        when(productoRepository.modificarSiStockEs(any(Producto.class), eq(12))).thenReturn(Optional.empty());

        assertThrows(StockCambiadoException.class,
                () -> servicio.modificarMiProducto(edicionConStockEsperado(true, 12)));

        verifyNoInteractions(alertas);
    }

    @Test
    @DisplayName("HU530-CP15: editar un producto inactivo sin activarlo no avisa de producto nuevo")
    void editarUnProductoInactivoSinActivarloNoAvisa() {
        when(usuarioEnSesion.idPorCorreo(CORREO)).thenReturn("v-1");
        when(productoRepository.buscarPorId("p-9"))
                .thenReturn(Optional.of(producto("p-9", "v-1").conDisponibilidad(false)));
        when(productoRepository.guardar(any(Producto.class))).thenAnswer(invocacion -> invocacion.getArgument(0));

        servicio.modificarMiProducto(edicion(false));

        verify(alertas, never()).notificarActivacion(any());
    }

    @Test
    @DisplayName("HU530-CP15: editar un producto inactivo marcándolo como disponible lo activa y avisa de producto nuevo")
    void editarUnProductoInactivoActivandoloAvisa() {
        when(usuarioEnSesion.idPorCorreo(CORREO)).thenReturn("v-1");
        when(productoRepository.buscarPorId("p-9"))
                .thenReturn(Optional.of(producto("p-9", "v-1").conDisponibilidad(false)));
        when(productoRepository.guardar(any(Producto.class))).thenAnswer(invocacion -> invocacion.getArgument(0));

        Producto guardado = servicio.modificarMiProducto(edicion(true));

        verify(alertas).notificarActivacion(guardado);
    }

    private Producto productoGuardado() {
        ArgumentCaptor<Producto> captor = ArgumentCaptor.forClass(Producto.class);
        verify(productoRepository).guardar(captor.capture());
        return captor.getValue();
    }

    private static Producto producto(String id, String vendedorId) {
        DatosProducto datos = new DatosProducto(
                new DatosProducto.DatosBasicos(
                        vendedorId,
                        "Teclado mecánico",
                        "Con cable",
                        new BigDecimal("89.50"),
                        12,
                        "cat-1",
                        ""),
                new DatosProducto.Configuracion(
                        true,
                        Descuento.sinDescuento(),
                        Descuento.sinDescuento()),
                new DatosProducto.Valoraciones(null, 0));

        return new Producto(id, datos);
    }

    private static CrearProductoCommand comando(BigDecimal precio, int stock, String categoriaId) {
        return new CrearProductoCommand(CORREO, "Teclado mecánico", "Con cable", precio, stock, categoriaId,
                "https://esibuy.test/teclado.png", true, new Descuento(true, new BigDecimal("10")),
                Descuento.sinDescuento());
    }

    private static CrearProductoCommand alta(boolean disponible) {
        return new CrearProductoCommand(CORREO, "Teclado mecánico", "Con cable", new BigDecimal("89.50"), 12, "cat-1",
                "", disponible, Descuento.sinDescuento(), Descuento.sinDescuento());
    }

    // Edición de p-9 con otro precio y otra categoría (cat-1 a cat-2), con el mismo nombre y sin imagen
    private static ModificarProductoCommand edicion(boolean disponible) {
        return edicionConStockEsperado(disponible, null);
    }

    // La misma edición, con el stock que vio el vendedor al abrir el formulario (HU34-CP21)
    private static ModificarProductoCommand edicionConStockEsperado(boolean disponible, Integer stockEsperado) {
        return new ModificarProductoCommand(CORREO, "p-9", "Teclado mecánico", "Con cable", new BigDecimal("59.90"), 12,
                "cat-2", "", disponible, Descuento.sinDescuento(), Descuento.sinDescuento(), stockEsperado);
    }

    private static ModificarProductoCommand modificacion(String productoId, String nombre, BigDecimal precio) {
        return new ModificarProductoCommand(CORREO, productoId, nombre, "Inalámbrico", precio, 5, "cat-2",
                "https://esibuy.test/rgb.png", false, new Descuento(true, new BigDecimal("20")),
                new Descuento(true, new BigDecimal("25")), null);
    }
}
