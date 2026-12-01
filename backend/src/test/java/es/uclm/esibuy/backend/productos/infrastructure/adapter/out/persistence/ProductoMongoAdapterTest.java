package es.uclm.esibuy.backend.productos.infrastructure.adapter.out.persistence;

import es.uclm.esibuy.backend.MongoTestcontainersConfig;
import es.uclm.esibuy.backend.productos.application.port.in.BuscarCatalogoQuery;
import es.uclm.esibuy.backend.productos.application.port.in.CriterioOrdenCatalogo;
import es.uclm.esibuy.backend.productos.application.port.in.ListarProductosQuery;
import es.uclm.esibuy.backend.productos.domain.exception.ProductoDuplicadoException;
import es.uclm.esibuy.backend.productos.domain.model.DatosProducto;
import es.uclm.esibuy.backend.productos.domain.model.Descuento;
import es.uclm.esibuy.backend.productos.domain.model.Producto;
import es.uclm.esibuy.backend.productos.domain.model.ProductoPage;
import es.uclm.esibuy.backend.shared.config.MongoConfig;
import es.uclm.esibuy.backend.shared.infrastructure.config.InicializadorColecciones;
import org.bson.Document;
import org.bson.types.Decimal128;
import org.bson.types.ObjectId;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.mongodb.test.autoconfigure.DataMongoTest;
import org.springframework.context.annotation.Import;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertInstanceOf;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

// Test de integración del adaptador de MongoDB de productos (HU31, T202). Usa un MongoDB real en Docker
// (Testcontainers): Docker Desktop debe estar abierto. InicializadorColecciones crea la colección productos
// con su validación, como en la aplicación real, así que un documento que no la cumpla hace fallar el test.
// También prueba el listado de los productos propios del vendedor (HU32, T184), el borrado físico (HU35, T346),
// el catálogo del cliente (HU7, T352) y el recuento de productos por categoría (HU39, T332).
// PENDIENTE DE CONFIRMAR CON EL EQUIPO: casos HU31-CP11, CP12 y CP23, HU32-CP01 a CP03, HU7-CP11 a CP15
// y HU39-CP02, propuestos. La media y el número de valoraciones (HU13, T415): caso HU13-CP24, propuesto.
// Todos los productos de un vendedor para sus estadísticas (HU17, T280): caso HU17-CP09, propuesto.
@DataMongoTest
@Import({ MongoTestcontainersConfig.class, MongoConfig.class, InicializadorColecciones.class })
class ProductoMongoAdapterTest {

    private static final String COLECCION = "productos";

    @Autowired
    private ProductoMongoRepository productoMongoRepository;

    @Autowired
    private MongoTemplate mongoTemplate;

    private ProductoMongoAdapter adapter;

    @BeforeEach
    void preparar() {
        productoMongoRepository.deleteAll();
        adapter = new ProductoMongoAdapter(productoMongoRepository, new ProductoDocumentMapper(), mongoTemplate);
    }

    private static Producto producto(String id, int stock) {
        return crearProducto(
                id,
                "v-1",
                "Teclado mecánico",
                "Switches rojos",
                new BigDecimal("89.50"),
                stock,
                "cat-2",
                "https://esibuy.test/teclado.png",
                true,
                new Descuento(true, new BigDecimal("12.5")),
                Descuento.sinDescuento());
    }

    private static Producto crearProducto(
            String id,
            String vendedorId,
            String nombre,
            String descripcion,
            BigDecimal precio,
            int stock,
            String categoriaId,
            String imagen,
            boolean disponible,
            Descuento descuento,
            Descuento descuentoPremium) {

        DatosProducto datos = new DatosProducto(
                new DatosProducto.DatosBasicos(
                        vendedorId, nombre, descripcion, precio, stock, categoriaId, imagen),
                new DatosProducto.Configuracion(
                        disponible, descuento, descuentoPremium),
                new DatosProducto.Valoraciones(null, 0));

        return new Producto(id, datos);
    }

    // MongoTemplate devuelve el documento tal cual está en MongoDB, sin pasar por
    // el mapper.
    private Document documentoEnBruto() {
        Document guardado = mongoTemplate.getCollection(COLECCION).find().first();
        assertNotNull(guardado);
        return guardado;
    }

    @Test
    @DisplayName("HU31-CP11: guardar un producto nuevo le asigna un id y lo deja en la colección productos")
    void guardarAsignaIdYLoGuardaEnProductos() {
        Producto guardado = adapter.guardar(producto(null, 12));

        assertNotNull(guardado.getId());
        Document documento = documentoEnBruto();
        assertEquals(guardado.getId(), documento.getObjectId("_id").toHexString());
        assertEquals("v-1", documento.getString("vendedorId"));
        assertEquals("cat-2", documento.getString("categoriaId"));
        assertFalse(documento.containsKey("_class"));
    }

    @Test
    @DisplayName("HU31-CP11: buscar por id devuelve el producto guardado con los mismos datos")
    void buscarPorIdDevuelveElProductoGuardado() {
        String id = adapter.guardar(producto(null, 12)).getId();

        Producto leido = adapter.buscarPorId(id).orElseThrow();

        assertEquals(id, leido.getId());
        assertEquals("v-1", leido.getVendedorId());
        assertEquals("Teclado mecánico", leido.getNombre());
        assertEquals("Switches rojos", leido.getDescripcion());
        assertEquals(new BigDecimal("89.50"), leido.getPrecio());
        assertEquals(12, leido.getStock());
        assertEquals("cat-2", leido.getCategoriaId());
        assertEquals("https://esibuy.test/teclado.png", leido.getImagen());
        assertTrue(leido.isDisponible());
        assertEquals(new Descuento(true, new BigDecimal("12.5")), leido.getDescuento());
        assertEquals(Descuento.sinDescuento(), leido.getDescuentoPremium());
    }

    @Test
    @DisplayName("HU31-CP12: buscar un producto que no existe devuelve vacío")
    void buscarPorIdDevuelveVacioSiNoExiste() {
        assertTrue(adapter.buscarPorId("6a0000000000000000000000").isEmpty());
    }

    @Test
    @DisplayName("HU31-CP23: el nombre cuenta como repetido aunque cambien las mayúsculas, pero solo para el mismo vendedor")
    void existePorVendedorYNombreNoDistingueMayusculas() {
        guardarProducto("v-1", "Teclado", "cat-1", "2026-10-01T10:00:00Z");

        assertTrue(adapter.existePorVendedorYNombre("v-1", "Teclado"));
        assertTrue(adapter.existePorVendedorYNombre("v-1", "teclado"));
        assertTrue(adapter.existePorVendedorYNombre("v-1", "TECLADO"));
        assertFalse(adapter.existePorVendedorYNombre("v-2", "Teclado"));
        assertFalse(adapter.existePorVendedorYNombre("v-1", "Ratón"));
    }

    @Test
    @DisplayName("HU31-CP23: el nombre se compara completo y como texto literal, no como expresión regular")
    void existePorVendedorYNombreComparaElNombreCompletoYLiteral() {
        guardarProducto("v-1", "Ratón (inalámbrico)", "cat-1", "2026-10-01T10:00:00Z");

        assertTrue(adapter.existePorVendedorYNombre("v-1", "Ratón (inalámbrico)"));
        assertFalse(adapter.existePorVendedorYNombre("v-1", "Ratón"));
        assertFalse(adapter.existePorVendedorYNombre("v-1", "Ratón (.*)"));
    }

    @Test
    @DisplayName("Persistencia: guardar un producto leído lo actualiza sin duplicarlo y conserva createdAt")
    void guardarUnProductoLeidoLoActualiza() {
        String id = adapter.guardar(producto(null, 12)).getId();
        Object creadoEn = documentoEnBruto().get("createdAt");

        adapter.guardar(producto(id, 3));

        assertEquals(1, mongoTemplate.getCollection(COLECCION).countDocuments());
        Document documento = documentoEnBruto();
        assertEquals(3, documento.getInteger("stock"));
        assertNotNull(creadoEn);
        assertEquals(creadoEn, documento.get("createdAt"));
        assertNotNull(documento.get("updatedAt"));
    }

    @Test
    @DisplayName("Persistencia: el precio y los porcentajes se guardan como número decimal, no como texto")
    void elPrecioSeGuardaComoNumero() {
        adapter.guardar(producto(null, 12));

        Document documento = documentoEnBruto();
        assertInstanceOf(Decimal128.class, documento.get("precio"));
        assertInstanceOf(Decimal128.class, documento.get("descuento", Document.class).get("porcentaje"));
    }

    // Listado de los productos propios (HU32, T184).

    // Guarda un producto y fija su createdAt a mano, para que el orden no dependa
    // del reloj.
    private String guardarProducto(String vendedorId, String nombre, String categoriaId, String creadoEn) {
        String id = adapter.guardar(crearProducto(
                null,
                vendedorId,
                nombre,
                "",
                new BigDecimal("10"),
                1,
                categoriaId,
                "",
                true,
                Descuento.sinDescuento(),
                Descuento.sinDescuento())).getId();

        mongoTemplate.updateFirst(
                Query.query(Criteria.where("_id").is(new ObjectId(id))),
                Update.update("createdAt", Date.from(Instant.parse(creadoEn))),
                COLECCION);

        return id;
    }

    private static List<String> nombres(ProductoPage pagina) {
        return pagina.productos().stream().map(Producto::getNombre).toList();
    }

    @Test
    @DisplayName("HU32-CP01: el listado solo devuelve los productos del vendedor, y el total solo cuenta los suyos")
    void listarPorVendedorSoloDevuelveLosSuyos() {
        guardarProducto("v-1", "Teclado mecánico", "cat-1", "2026-10-01T10:00:00Z");
        guardarProducto("v-2", "Teclado de otro vendedor", "cat-1", "2026-10-02T10:00:00Z");

        ProductoPage pagina = adapter.listarPorVendedor("v-1", new ListarProductosQuery(null, null, 0, 10));

        assertEquals(List.of("Teclado mecánico"), nombres(pagina));
        assertEquals(1, pagina.totalElementos());
    }

    @Test
    @DisplayName("HU32-CP02: la búsqueda por nombre no distingue mayúsculas y trata el texto como literal")
    void listarPorVendedorBuscaPorNombreSinDistinguirMayusculas() {
        guardarProducto("v-1", "Teclado mecánico", "cat-1", "2026-10-01T10:00:00Z");
        guardarProducto("v-1", "TECLADO numérico", "cat-1", "2026-10-02T10:00:00Z");
        guardarProducto("v-1", "Ratón (inalámbrico)", "cat-2", "2026-10-03T10:00:00Z");

        assertEquals(List.of("TECLADO numérico", "Teclado mecánico"), nombres(
                adapter.listarPorVendedor("v-1", new ListarProductosQuery("teclado", null, 0, 10))));
        // El paréntesis no se interpreta como expresión regular
        assertEquals(List.of("Ratón (inalámbrico)"), nombres(
                adapter.listarPorVendedor("v-1", new ListarProductosQuery("(inal", null, 0, 10))));
    }

    @Test
    @DisplayName("HU32-CP02: el filtro por categoría se puede combinar con la búsqueda")
    void listarPorVendedorFiltraPorCategoriaYBusqueda() {
        guardarProducto("v-1", "Teclado mecánico", "cat-1", "2026-10-01T10:00:00Z");
        guardarProducto("v-1", "Teclado numérico", "cat-2", "2026-10-02T10:00:00Z");
        guardarProducto("v-1", "Ratón", "cat-2", "2026-10-03T10:00:00Z");

        assertEquals(List.of("Ratón", "Teclado numérico"), nombres(
                adapter.listarPorVendedor("v-1", new ListarProductosQuery(null, "cat-2", 0, 10))));
        assertEquals(List.of("Teclado numérico"), nombres(
                adapter.listarPorVendedor("v-1", new ListarProductosQuery("teclado", "cat-2", 0, 10))));
    }

    @Test
    @DisplayName("HU32-CP03: el listado va del más reciente al más antiguo, paginado y con el total completo")
    void listarPorVendedorPaginaDelMasRecienteAlMasAntiguo() {
        guardarProducto("v-1", "Antiguo", "cat-1", "2026-10-01T10:00:00Z");
        guardarProducto("v-1", "Reciente", "cat-1", "2026-10-03T10:00:00Z");
        guardarProducto("v-1", "Intermedio", "cat-1", "2026-10-02T10:00:00Z");

        ProductoPage primera = adapter.listarPorVendedor("v-1", new ListarProductosQuery(null, null, 0, 2));
        ProductoPage segunda = adapter.listarPorVendedor("v-1", new ListarProductosQuery(null, null, 1, 2));

        assertEquals(List.of("Reciente", "Intermedio"), nombres(primera));
        assertEquals(List.of("Antiguo"), nombres(segunda));
        assertEquals(3, segunda.totalElementos());
    }

    @Test
    @DisplayName("HU31-CP24: la base de datos rechaza un nombre repetido del mismo vendedor aunque se salte la comprobación previa")
    void guardarRechazaUnNombreRepetidoDelMismoVendedor() {
        adapter.guardar(productoNuevo("v-1", "Teclado"));

        assertThrows(ProductoDuplicadoException.class, () -> adapter.guardar(productoNuevo("v-1", "TECLADO")));
        assertDoesNotThrow(() -> adapter.guardar(productoNuevo("v-2", "Teclado")));
        assertEquals(2, mongoTemplate.getCollection(COLECCION).countDocuments());
    }

    // T258: el dominio guarda el nombre recortado, así que el índice único también
    // para los espacios.
    @Test
    @DisplayName("HU31-CP25: la base de datos rechaza el mismo nombre con espacios en los extremos")
    void guardarRechazaUnNombreRepetidoConEspacios() {
        adapter.guardar(productoNuevo("v-1", "Teclado"));
        Producto conEspacios = productoNuevo("v-1", "  Teclado ");

        assertThrows(ProductoDuplicadoException.class, () -> adapter.guardar(conEspacios));
        assertEquals(1, mongoTemplate.getCollection(COLECCION).countDocuments());
    }

    @Test
    @DisplayName("HU35-CP03: eliminar un producto lo borra de la colección (borrado físico) y deja los demás")
    void eliminarBorraElDocumentoYDejaLosDemas() {
        String id = adapter.guardar(productoNuevo("v-1", "Teclado")).getId();
        String otro = adapter.guardar(productoNuevo("v-1", "Ratón")).getId();

        adapter.eliminar(id);

        assertTrue(adapter.buscarPorId(id).isEmpty());
        assertTrue(adapter.buscarPorId(otro).isPresent());
        assertEquals(1, mongoTemplate.getCollection(COLECCION).countDocuments());
    }

    // Recuento de productos por categoría (HU39, T332).

    @Test
    @DisplayName("HU39-CP02: el recuento agrupa los productos de todos los vendedores por su categoría")
    void contarPorCategoriaAgrupaLosProductos() {
        guardarProducto("v-1", "Teclado", "cat-1", "2026-10-01T10:00:00Z");
        guardarProducto("v-2", "Ratón", "cat-1", "2026-10-02T10:00:00Z");
        guardarProducto("v-1", "Lámpara", "cat-2", "2026-10-03T10:00:00Z");

        assertEquals(Map.of("cat-1", 2L, "cat-2", 1L), adapter.contarPorCategoria());
    }

    @Test
    @DisplayName("HU39-CP02: sin productos el recuento está vacío")
    void contarPorCategoriaSinProductosDevuelveVacio() {
        assertTrue(adapter.contarPorCategoria().isEmpty());
    }

    @Test
    @DisplayName("HU7-CP11: el catálogo solo devuelve productos disponibles, de todos los vendedores")
    void buscarEnCatalogoSoloDevuelveDisponiblesDeTodosLosVendedores() {
        adapter.guardar(productoNuevo("v-1", "Teclado"));
        adapter.guardar(productoNuevo("v-2", "Ratón"));
        adapter.guardar(crearProducto(
                null,
                "v-1",
                "Monitor retirado",
                "",
                new BigDecimal("10"),
                1,
                "cat-1",
                "",
                false,
                Descuento.sinDescuento(),
                Descuento.sinDescuento()));

        ProductoPage pagina = adapter.buscarEnCatalogo(sinFiltros());

        // Como un Set: el orden del catálogo no se fija hasta el ciclo 6.
        assertEquals(Set.of("Teclado", "Ratón"), Set.copyOf(nombres(pagina)));
        assertEquals(2, pagina.totalElementos());
    }

    @Test
    @DisplayName("HU7: los filtros de stock y ofertas se combinan en la consulta paginada")
    void buscarEnCatalogoFiltraPorStockYOfertas() {
        adapter.guardar(crearProducto(null, "v-1", "Sin stock con oferta", "",
                new BigDecimal("10"), 0, "cat-1", "", true,
                new Descuento(true, new BigDecimal("10")), Descuento.sinDescuento()));
        adapter.guardar(crearProducto(null, "v-2", "Con stock sin oferta", "",
                new BigDecimal("10"), 5, "cat-1", "", true,
                Descuento.sinDescuento(), Descuento.sinDescuento()));
        adapter.guardar(crearProducto(null, "v-3", "Con stock y oferta", "",
                new BigDecimal("10"), 3, "cat-1", "", true,
                new Descuento(true, new BigDecimal("15")), Descuento.sinDescuento()));

        ProductoPage soloStock = adapter.buscarEnCatalogo(
                new BuscarCatalogoQuery(null, null, null, true, false, false, null, null, CriterioOrdenCatalogo.NOMBRE, false, 0, 10));
        adapter.guardar(crearProducto(null, "v-4", "Solo oferta Premium", "",
                new BigDecimal("10"), 2, "cat-1", "", true,
                Descuento.sinDescuento(), new Descuento(true, new BigDecimal("20"))));

        ProductoPage soloOfertas = adapter.buscarEnCatalogo(
                new BuscarCatalogoQuery(null, null, null, false, true, false, null, null, CriterioOrdenCatalogo.NOMBRE, false, 0, 10));
        ProductoPage ofertasPremium = adapter.buscarEnCatalogo(
                new BuscarCatalogoQuery(null, null, null, false, true, true, null, null, CriterioOrdenCatalogo.NOMBRE, false, 0, 10));
        ProductoPage stockYOfertas = adapter.buscarEnCatalogo(
                new BuscarCatalogoQuery(null, null, null, true, true, false, null, null, CriterioOrdenCatalogo.NOMBRE, false, 0, 10));

        assertEquals(List.of("Con stock sin oferta", "Con stock y oferta"), nombres(soloStock));
        assertEquals(List.of("Con stock y oferta", "Sin stock con oferta"), nombres(soloOfertas));
        assertEquals(List.of("Con stock y oferta", "Sin stock con oferta", "Solo oferta Premium"), nombres(ofertasPremium));
        assertEquals(List.of("Con stock y oferta"), nombres(stockYOfertas));
    }

    @Test
    @DisplayName("HU7: el rango de precio filtra los productos de forma inclusiva")
    void buscarEnCatalogoFiltraPorRangoDePrecio() {
        adapter.guardar(crearProducto(null, "v-1", "Producto barato", "",
                new BigDecimal("24.99"), 5, "cat-1", "", true,
                Descuento.sinDescuento(), Descuento.sinDescuento()));
        adapter.guardar(crearProducto(null, "v-2", "Producto dentro", "",
                new BigDecimal("75.00"), 5, "cat-1", "", true,
                Descuento.sinDescuento(), Descuento.sinDescuento()));
        adapter.guardar(crearProducto(null, "v-3", "Producto caro", "",
                new BigDecimal("150.01"), 5, "cat-1", "", true,
                Descuento.sinDescuento(), Descuento.sinDescuento()));

        ProductoPage resultado = adapter.buscarEnCatalogo(
                new BuscarCatalogoQuery(null, null, null, false, false, false, new BigDecimal("24.99"), new BigDecimal("75.00"),
                        CriterioOrdenCatalogo.NOMBRE, false, 0, 10));

        assertEquals(List.of("Producto barato", "Producto dentro"), nombres(resultado));
    }

    @Test
    @DisplayName("HU7: el máximo disponible respeta los filtros activos e ignora el límite superior del precio")
    void precioMaximoEnCatalogoRespetaFiltrosYOmiteElMaximoSeleccionado() {
        adapter.guardar(crearProducto(null, "v-1", "Producto barato", "", new BigDecimal("24.99"), 5,
                "cat-1", "", true, Descuento.sinDescuento(), Descuento.sinDescuento()));
        adapter.guardar(crearProducto(null, "v-2", "Producto dentro", "", new BigDecimal("75.00"), 5,
                "cat-1", "", true, Descuento.sinDescuento(), Descuento.sinDescuento()));
        adapter.guardar(crearProducto(null, "v-3", "Producto caro", "", new BigDecimal("150.01"), 5,
                "cat-1", "", true, Descuento.sinDescuento(), Descuento.sinDescuento()));
        adapter.guardar(crearProducto(null, "v-4", "Producto de otra categoría", "", new BigDecimal("999.00"), 5,
                "cat-2", "", true, Descuento.sinDescuento(), Descuento.sinDescuento()));
        adapter.guardar(crearProducto(null, "v-5", "Producto no disponible", "", new BigDecimal("500.00"), 5,
                "cat-1", "", false, Descuento.sinDescuento(), Descuento.sinDescuento()));

        BuscarCatalogoQuery filtrosDePrecio = new BuscarCatalogoQuery(null, "cat-1", null, false, false, false,
                new BigDecimal("24.99"), new BigDecimal("75.00"), CriterioOrdenCatalogo.NOMBRE, false, 0, 10);
        BuscarCatalogoQuery minimoSuperiorAlCatalogo = new BuscarCatalogoQuery(null, "cat-1", null, false, false, false,
                new BigDecimal("200.00"), new BigDecimal("75.00"), CriterioOrdenCatalogo.NOMBRE, false, 0, 10);

        assertEquals(new BigDecimal("150.01"), adapter.precioMaximoEnCatalogo(filtrosDePrecio));
        assertEquals(List.of("Producto barato", "Producto dentro"), nombres(adapter.buscarEnCatalogo(filtrosDePrecio)));
        // El dominio del deslizador no debe colapsar a cero al seleccionar un mínimo superior a todos los precios.
        assertEquals(new BigDecimal("150.01"), adapter.precioMaximoEnCatalogo(minimoSuperiorAlCatalogo));
        assertTrue(adapter.buscarEnCatalogo(minimoSuperiorAlCatalogo).productos().isEmpty());
    }

    @Test
    @DisplayName("HU7-CP12: la búsqueda por nombre no distingue mayúsculas ni tildes")
    void buscarEnCatalogoBuscaSinDistinguirMayusculasNiTildes() {
        adapter.guardar(productoNuevo("v-1", "Lámpara de escritorio"));
        adapter.guardar(productoNuevo("v-2", "Teclado"));

        // Sin tilde y en mayúsculas, y con tilde en minúsculas: las dos encuentran
        // «Lámpara».
        assertEquals(List.of("Lámpara de escritorio"), nombres(adapter.buscarEnCatalogo(buscando("LAMPARA"))));
        assertEquals(List.of("Lámpara de escritorio"), nombres(adapter.buscarEnCatalogo(buscando("lámpara"))));
    }

    @Test
    @DisplayName("HU7-CP12: la búsqueda trata el texto como literal, no como expresión regular")
    void buscarEnCatalogoTrataLaBusquedaComoTextoLiteral() {
        adapter.guardar(productoNuevo("v-1", "Cable (USB-C)"));
        adapter.guardar(productoNuevo("v-1", "Cable USB"));

        // «(» y «.*» se buscan como caracteres: como regex, «(usb» no compilaría y «.*»
        // lo encontraría todo.
        assertEquals(List.of("Cable (USB-C)"), nombres(adapter.buscarEnCatalogo(buscando("(usb"))));
        assertEquals(List.of(), nombres(adapter.buscarEnCatalogo(buscando(".*"))));
    }

    @Test
    @DisplayName("HU7-CP13: el filtro por categoría se puede combinar con la búsqueda")
    void buscarEnCatalogoFiltraPorCategoriaYBusqueda() {
        // Dos «Teclado» de vendedores distintos (un vendedor no repite nombre): uno en
        // cat-1 y otro en cat-2.
        guardarProducto("v-1", "Teclado", "cat-1", "2026-10-01T10:00:00Z");
        guardarProducto("v-2", "Teclado", "cat-2", "2026-10-02T10:00:00Z");
        guardarProducto("v-2", "Ratón", "cat-2", "2026-10-03T10:00:00Z");

        ProductoPage pagina = adapter.buscarEnCatalogo(
                new BuscarCatalogoQuery("teclado", "cat-2", null, false, false, false, null, null, CriterioOrdenCatalogo.NOMBRE, false, 0, 10));

        assertEquals(1, pagina.totalElementos());
        assertEquals("Teclado", pagina.productos().getFirst().getNombre());
        assertEquals("cat-2", pagina.productos().getFirst().getCategoriaId());
    }

    @Test
    @DisplayName("HU7-CP14: el catálogo se ordena por nombre en los dos sentidos, paginado y con el total completo")
    void buscarEnCatalogoOrdenaPorNombreYPagina() {
        // Guardados fuera de orden y sin tilde inicial, para no depender del orden
        // alfabético en español.
        adapter.guardar(productoNuevo("v-1", "Cesta"));
        adapter.guardar(productoNuevo("v-1", "Atril"));
        adapter.guardar(productoNuevo("v-2", "Banco"));

        ProductoPage ascendente = adapter.buscarEnCatalogo(
                new BuscarCatalogoQuery(null, null, null, false, false, false, null, null, CriterioOrdenCatalogo.NOMBRE, false, 0, 2));
        ProductoPage descendente = adapter.buscarEnCatalogo(
                new BuscarCatalogoQuery(null, null, null, false, false, false, null, null, CriterioOrdenCatalogo.NOMBRE, true, 0, 2));

        assertEquals(List.of("Atril", "Banco"), nombres(ascendente));
        assertEquals(3, ascendente.totalElementos());
        assertEquals(List.of("Cesta", "Banco"), nombres(descendente));
    }

    @Test
    @DisplayName("HU7: ordena el catálogo por precio ascendente y descendente")
    void buscarEnCatalogoOrdenaPorPrecio() {
        adapter.guardar(crearProducto(null, "v-1", "Precio medio", "",
                new BigDecimal("50.00"), 5, "cat-1", "", true,
                Descuento.sinDescuento(), Descuento.sinDescuento()));
        adapter.guardar(crearProducto(null, "v-1", "Precio bajo", "",
                new BigDecimal("10.00"), 5, "cat-1", "", true,
                Descuento.sinDescuento(), Descuento.sinDescuento()));
        adapter.guardar(crearProducto(null, "v-2", "Precio alto", "",
                new BigDecimal("100.00"), 5, "cat-1", "", true,
                Descuento.sinDescuento(), Descuento.sinDescuento()));

        ProductoPage ascendente = adapter.buscarEnCatalogo(
                new BuscarCatalogoQuery(null, null, null, false, false, false, null, null,
                        CriterioOrdenCatalogo.PRECIO, false, 0, 10));
        ProductoPage descendente = adapter.buscarEnCatalogo(
                new BuscarCatalogoQuery(null, null, null, false, false, false, null, null,
                        CriterioOrdenCatalogo.PRECIO, true, 0, 10));

        assertEquals(List.of("Precio bajo", "Precio medio", "Precio alto"), nombres(ascendente));
        assertEquals(List.of("Precio alto", "Precio medio", "Precio bajo"), nombres(descendente));
    }

    // Valoración mínima y orden por valoración (HU7) con la media de las
    // valoraciones de HU13 (T415). Un producto
    // sin valoraciones no llega a ningún mínimo y al ordenar cuenta como el que
    // menos.
    @Test
    @DisplayName("HU7-CP15: con una valoración mínima solo salen los productos con esa media o más")
    void buscarEnCatalogoConValoracionMinimaFiltraPorLaMedia() {
        guardarValorado("Atril", 4.5);
        guardarValorado("Banco", 3.0);
        adapter.guardar(productoNuevo("v-1", "Cesta"));

        ProductoPage desdeCuatro = adapter.buscarEnCatalogo(
                new BuscarCatalogoQuery(null, null, 4, false, false, false, null, null, CriterioOrdenCatalogo.NOMBRE, false, 0, 10));
        ProductoPage desdeTres = adapter.buscarEnCatalogo(
                new BuscarCatalogoQuery(null, null, 3, false, false, false, null, null, CriterioOrdenCatalogo.NOMBRE, false, 0, 10));

        assertEquals(List.of("Atril"), nombres(desdeCuatro));
        assertEquals(1, desdeCuatro.totalElementos());
        assertEquals(List.of("Atril", "Banco"), nombres(desdeTres));
    }

    @Test
    @DisplayName("HU7-CP15: por valoración ordena por la media, desempata por nombre y sin valoraciones es la menor")
    void buscarEnCatalogoPorValoracionOrdenaPorLaMedia() {
        adapter.guardar(productoNuevo("v-1", "Atril"));
        guardarValorado("Cesta", 4.0);
        guardarValorado("Banco", 4.0);
        guardarValorado("Dado", 2.0);

        ProductoPage descendente = adapter.buscarEnCatalogo(
                new BuscarCatalogoQuery(null, null, null, false, false, false, null, null, CriterioOrdenCatalogo.VALORACION, true, 0, 10));
        ProductoPage ascendente = adapter.buscarEnCatalogo(
                new BuscarCatalogoQuery(null, null, null, false, false, false, null, null, CriterioOrdenCatalogo.VALORACION, false, 0, 10));

        // Banco y Cesta empatan a 4,0: el empate se resuelve de la A a la Z en los dos
        // sentidos
        assertEquals(List.of("Banco", "Cesta", "Dado", "Atril"), nombres(descendente));
        assertEquals(List.of("Atril", "Dado", "Banco", "Cesta"), nombres(ascendente));
    }

    private void guardarValorado(String nombre, double media) {
        String id = adapter.guardar(productoNuevo("v-1", nombre)).getId();
        adapter.actualizarValoracion(id, media, 2);
    }

    // Catálogo sin búsqueda, categoría ni valoración mínima, por nombre de la A a
    // la Z, primera página de 10.
    private static BuscarCatalogoQuery sinFiltros() {
        return new BuscarCatalogoQuery(null, null, null, false, false, false, null, null, CriterioOrdenCatalogo.NOMBRE, false, 0, 10);
    }

    // Como sinFiltros, pero buscando ese texto en el nombre.
    private static BuscarCatalogoQuery buscando(String texto) {
        return new BuscarCatalogoQuery(texto, null, null, false, false, false, null, null, CriterioOrdenCatalogo.NOMBRE, false, 0, 10);
    }

    private static Producto productoNuevo(String vendedorId, String nombre) {
        return crearProducto(
                null,
                vendedorId,
                nombre,
                "",
                new BigDecimal("10"),
                1,
                "cat-1",
                "",
                true,
                Descuento.sinDescuento(),
                Descuento.sinDescuento());
    }

    // Stock al realizar un pedido (HU10): se descuenta en una sola operación de
    // MongoDB, condicionada al stock
    // Media y número de valoraciones del producto (HU13, T415): el módulo de
    // valoraciones los calcula con todas las
    // valoraciones del producto y el adaptador solo los guarda, para que el
    // catálogo pueda ordenar y filtrar por ellos.
    @Test
    @DisplayName("HU13-CP24: guarda en el producto la media y el número de valoraciones que recibe")
    void guardaLaMediaYElNumeroDeValoraciones() {
        String id = adapter.guardar(producto(null, 5)).getId();

        adapter.actualizarValoracion(id, 4.5, 2);

        Document guardado = documentoEnBruto();
        assertEquals(4.5, ((Number) guardado.get("valoracionMedia")).doubleValue());
        assertEquals(2, guardado.getInteger("numeroValoraciones"));
    }

    @Test
    @DisplayName("HU13-CP24: una actualización nueva sustituye la media y el número y no toca el resto del producto")
    void unaActualizacionNuevaSustituyeLaMediaYElNumero() {
        String id = adapter.guardar(producto(null, 5)).getId();

        adapter.actualizarValoracion(id, 4.5, 2);
        adapter.actualizarValoracion(id, 4.0, 3);

        Document guardado = documentoEnBruto();
        assertEquals(4.0, ((Number) guardado.get("valoracionMedia")).doubleValue());
        assertEquals(3, guardado.getInteger("numeroValoraciones"));
        assertEquals("Teclado mecánico", guardado.getString("nombre"));
        assertEquals(5, guardado.getInteger("stock"));
    }

    @Test
    @DisplayName("HU13-CP25: al leer el producto trae su media y su número de valoraciones")
    void alLeerElProductoTraeSuMediaYSuNumero() {
        String id = adapter.guardar(producto(null, 5)).getId();
        adapter.actualizarValoracion(id, 4.5, 2);

        Producto leido = adapter.buscarPorId(id).orElseThrow();

        assertEquals(4.5, leido.getValoracionMedia());
        assertEquals(2, leido.getNumeroValoraciones());
    }

    @Test
    @DisplayName("HU13-CP25: modificar el producto conserva su media y su número de valoraciones")
    void modificarElProductoConservaSuMediaYSuNumero() {
        String id = adapter.guardar(producto(null, 5)).getId();
        adapter.actualizarValoracion(id, 4.5, 2);

        adapter.guardar(producto(id, 9));

        Document guardado = documentoEnBruto();
        assertEquals(9, guardado.getInteger("stock"));
        assertEquals(4.5, ((Number) guardado.get("valoracionMedia")).doubleValue());
        assertEquals(2, guardado.getInteger("numeroValoraciones"));
    }

    @Test
    @DisplayName("HU10-CP15: descontar stock lo resta si hay suficiente y no lo deja negativo")
    void descontarStockLoRestaSiHaySuficiente() {
        String id = adapter.guardar(producto(null, 5)).getId();

        assertTrue(adapter.descontarStock(id, 3));
        assertFalse(adapter.descontarStock(id, 3));
        assertEquals(2, adapter.buscarPorId(id).orElseThrow().getStock());
    }

    @Test
    @DisplayName("HU47-CP03: un producto no disponible no se puede comprar aunque tenga stock")
    void productoNoDisponibleNoSePuedeComprarAunqueTengaStock() {
        Producto producto = producto(null, 5).conDisponibilidad(false);
        String id = adapter.guardar(producto).getId();

        assertFalse(adapter.descontarStock(id, 1));
        assertEquals(5, adapter.buscarPorId(id).orElseThrow().getStock());
    }

    @Test
    @DisplayName("HU47-CP02: listar todos los productos devuelve solo los del vendedor indicado")
    void listarTodosPorVendedorDevuelveSoloLosDelVendedor() {
        adapter.guardar(producto(null, 5));
        Producto deOtroVendedor = crearProducto(
                null,
                "v-2",
                "Ratón",
                "Óptico",
                new BigDecimal("20.00"),
                2,
                "cat-2",
                "https://esibuy.test/raton.png",
                true,
                Descuento.sinDescuento(),
                Descuento.sinDescuento());
        adapter.guardar(deOtroVendedor);

        List<Producto> productos = adapter.listarTodosPorVendedor("v-1");

        assertEquals(1, productos.size());
        assertEquals("v-1", productos.get(0).getVendedorId());
    }

    @Test
    @DisplayName("HU10-CP15: dos descuentos a la vez del último stock no lo dejan negativo")
    void dosDescuentosALaVezNoDejanElStockNegativo() throws Exception {
        String id = adapter.guardar(producto(null, 1)).getId();

        List<Callable<Boolean>> compras = List.of(() -> adapter.descontarStock(id, 1),
                () -> adapter.descontarStock(id, 1));
        ExecutorService hilos = Executors.newFixedThreadPool(2);
        List<Boolean> resultados = new ArrayList<>();
        for (Future<Boolean> compra : hilos.invokeAll(compras)) {
            resultados.add(compra.get());
        }
        hilos.shutdown();

        assertEquals(1, resultados.stream().filter(Boolean::booleanValue).count());
        assertEquals(0, adapter.buscarPorId(id).orElseThrow().getStock());
    }

    @Test
    @DisplayName("HU10-CP15: reponer stock devuelve las unidades descontadas")
    void reponerStockDevuelveLasUnidades() {
        String id = adapter.guardar(producto(null, 5)).getId();
        adapter.descontarStock(id, 4);

        adapter.reponerStock(id, 4);

        assertEquals(5, adapter.buscarPorId(id).orElseThrow().getStock());
    }

    @Test
    @DisplayName("HU529-CP23: reponer stock devuelve el producto como estaba antes, para avisar a las alertas; vacío si no existe")
    void reponerStockDevuelveElProductoComoEstabaAntes() {
        String id = adapter.guardar(producto(null, 0)).getId();

        Producto antes = adapter.reponerStock(id, 3).orElseThrow();

        assertEquals(0, antes.getStock());
        assertEquals(id, antes.getId());
        assertEquals(3, adapter.buscarPorId(id).orElseThrow().getStock());
        assertTrue(adapter.reponerStock("000000000000000000000000", 1).isEmpty());
    }

    // El vendedor abrió el formulario con 5 unidades. Si siguen siendo 5, se guarda su edición (sin tocar las
    // valoraciones); si entretanto se ha vendido una, no se toca nada
    @Test
    @DisplayName("HU34-CP21: modificar con el stock esperado guarda si el stock sigue siendo ese y no toca nada si ha cambiado")
    void modificarSiStockEsGuardaSoloSiNoHaCambiado() {
        String id = adapter.guardar(producto(null, 5)).getId();
        adapter.actualizarValoracion(id, 4.5, 2);
        Producto editado = crearProducto(id, "v-1", "Teclado inalámbrico", "Bluetooth", new BigDecimal("79.90"), 8,
                "cat-2", "", true, Descuento.sinDescuento(), Descuento.sinDescuento());

        Producto guardado = adapter.modificarSiStockEs(editado, 5).orElseThrow();

        assertEquals("Teclado inalámbrico", guardado.getNombre());
        assertEquals("Bluetooth", guardado.getDescripcion());
        assertEquals("cat-2", guardado.getCategoriaId());
        assertEquals(8, guardado.getStock());
        assertEquals(0, new BigDecimal("79.90").compareTo(guardado.getPrecio()));
        assertEquals(4.5, guardado.getValoracionMedia());
        assertEquals(2, guardado.getNumeroValoraciones());

        adapter.descontarStock(id, 1);
        assertTrue(adapter.modificarSiStockEs(editado, 8).isEmpty());
        assertEquals(7, adapter.buscarPorId(id).orElseThrow().getStock());
    }

    // El validador de la colección no exige el descuento, pero el dominio sí: un documento antiguo sin él
    @Test
    @DisplayName("HU529-CP35: si el producto guardado no cumple el dominio, reponer stock suma igual las unidades y no lanza")
    void reponerStockDeUnDocumentoQueNoCumpleElDominioNoLanza() {
        String id = adapter.guardar(producto(null, 0)).getId();
        mongoTemplate.updateFirst(Query.query(Criteria.where("_id").is(new ObjectId(id))),
                new Update().unset("descuento"), COLECCION);

        Optional<Producto> antes = assertDoesNotThrow(() -> adapter.reponerStock(id, 3));

        assertTrue(antes.isEmpty());
        assertEquals(3, documentoEnBruto().getInteger("stock"));
    }

    // El vendedor lee el producto (stock 5), un cliente compra 2 y después se desactiva: el stock sigue en 3
    @Test
    @DisplayName("HU529-CP33: cambiar la disponibilidad no pisa el stock que ha cambiado entre medias y devuelve el producto como estaba")
    void cambiarDisponibilidadNoPisaElStock() {
        String id = adapter.guardar(producto(null, 5)).getId();
        Producto leidoPorElVendedor = adapter.buscarPorId(id).orElseThrow();
        adapter.descontarStock(id, 2);

        Producto antes = adapter.cambiarDisponibilidad(id, false).orElseThrow();

        assertEquals(5, leidoPorElVendedor.getStock());
        assertTrue(antes.isDisponible());
        assertEquals(3, antes.getStock());
        Producto despues = adapter.buscarPorId(id).orElseThrow();
        assertFalse(despues.isDisponible());
        assertEquals(3, despues.getStock());
        assertTrue(adapter.cambiarDisponibilidad("000000000000000000000000", true).isEmpty());
    }

    @Test
    @DisplayName("HU17-CP09: listarTodosPorVendedor devuelve todos sus productos, también los no disponibles, sin paginar")
    void listarTodosPorVendedorIncluyeLosNoDisponiblesSinPaginar() {
        for (int i = 1; i <= 12; i++) {
            adapter.guardar(productoNuevo("v-1", "Producto " + i));
        }
        Producto noDisponible = adapter.guardar(productoNuevo("v-1", "No disponible").conDisponibilidad(false));
        adapter.guardar(productoNuevo("v-2", "De otro vendedor"));

        List<Producto> productos = adapter.listarTodosPorVendedor("v-1");

        assertEquals(13, productos.size());
        assertTrue(productos.stream().allMatch(producto -> producto.getVendedorId().equals("v-1")));
        assertTrue(productos.stream().anyMatch(producto -> producto.getId().equals(noDisponible.getId())));
        assertTrue(adapter.listarTodosPorVendedor("v-sin-productos").isEmpty());
    }
}
