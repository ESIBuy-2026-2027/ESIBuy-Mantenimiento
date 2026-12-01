package es.uclm.esibuy.backend.alertas.infrastructure.adapter.out.persistence;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Set;

import org.bson.Document;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.mongodb.test.autoconfigure.DataMongoTest;
import org.springframework.context.annotation.Import;
import org.springframework.data.mongodb.core.MongoTemplate;

import es.uclm.esibuy.backend.MongoTestcontainersConfig;
import es.uclm.esibuy.backend.alertas.domain.model.Alerta;
import es.uclm.esibuy.backend.alertas.domain.model.AlertaPage;
import es.uclm.esibuy.backend.alertas.domain.model.TipoAlerta;
import es.uclm.esibuy.backend.shared.config.MongoConfig;
import es.uclm.esibuy.backend.shared.infrastructure.config.InicializadorColecciones;

// Test de integración del adaptador de MongoDB de las alertas (AB#529). Usa un MongoDB real en Docker
// (Testcontainers): Docker Desktop debe estar abierto. InicializadorColecciones crea las colecciones con su
// validación y sus índices, como en la aplicación real.
// PENDIENTE DE CONFIRMAR CON EL EQUIPO: caso HU529-CP15, propuesto.
@DataMongoTest
@Import({ MongoTestcontainersConfig.class, MongoConfig.class, InicializadorColecciones.class })
class AlertaMongoAdapterTest {

    private static final Instant AYER = Instant.parse("2026-11-25T10:00:00Z");
    private static final Instant HOY = Instant.parse("2026-11-26T10:00:00Z");

    @Autowired
    private AlertaMongoRepository alertaMongoRepository;

    @Autowired
    private MongoTemplate mongoTemplate;

    private AlertaMongoAdapter adapter;

    @BeforeEach
    void preparar() {
        alertaMongoRepository.deleteAll();
        adapter = new AlertaMongoAdapter(alertaMongoRepository, new AlertaDocumentMapper());
    }

    // Todas las alertas del cliente en una sola página (los tests de aquí guardan pocas)
    private List<Alerta> alertasDe(String clienteId) {
        return adapter.buscarPorCliente(clienteId, 0, 50).alertas();
    }

    // Paginación de las alertas, por si un cliente acumula muchas (sin HU: mejora técnica)
    @Test
    @DisplayName("paginación de alertas: devuelve la página pedida, de la más reciente a la más antigua, con el total de alertas del cliente")
    void devuelveLaPaginaPedidaConElTotal() {
        adapter.guardarTodas(List.of(
                Alerta.disponibilidad("c-1", "p-1", "Teclado", "", Instant.parse("2026-11-21T10:00:00Z")),
                Alerta.disponibilidad("c-1", "p-2", "Ratón", "", Instant.parse("2026-11-22T10:00:00Z")),
                Alerta.disponibilidad("c-1", "p-3", "Monitor", "", Instant.parse("2026-11-23T10:00:00Z")),
                Alerta.disponibilidad("c-2", "p-1", "Teclado", "", HOY)));

        AlertaPage segunda = adapter.buscarPorCliente("c-1", 1, 2);

        assertEquals(List.of("p-1"), segunda.alertas().stream().map(Alerta::getProductoId).toList());
        assertEquals(1, segunda.pagina());
        assertEquals(2, segunda.tamano());
        assertEquals(3, segunda.totalElementos());
        assertEquals(List.of("p-3", "p-2"),
                adapter.buscarPorCliente("c-1", 0, 2).alertas().stream().map(Alerta::getProductoId).toList());
        assertTrue(adapter.buscarPorCliente("c-1", 5, 2).alertas().isEmpty());
    }

    @Test
    @DisplayName("paginación de alertas: cuenta las sin leer del cliente en todas las páginas, sin contar las leídas ni las de otros")
    void cuentaLasSinLeerDelCliente() {
        adapter.guardarTodas(List.of(
                Alerta.disponibilidad("c-1", "p-1", "Teclado", "", AYER),
                Alerta.disponibilidad("c-1", "p-2", "Ratón", "", HOY),
                Alerta.disponibilidad("c-1", "p-3", "Monitor", "", HOY).marcarComoLeida(),
                Alerta.disponibilidad("c-2", "p-1", "Teclado", "", HOY)));

        assertEquals(2, adapter.contarSinLeer("c-1"));
        assertEquals(0, adapter.contarSinLeer("c-3"));
    }

    @Test
    @DisplayName("HU529-CP15: guarda varias alertas a la vez y cada cliente recupera solo las suyas, de la más reciente a la más antigua")
    void guardaVariasYCadaClienteRecuperaLasSuyas() {
        adapter.guardarTodas(List.of(
                Alerta.disponibilidad("c-1", "p-1", "Teclado", "https://img.test/p.png", AYER),
                Alerta.bajadaDePrecio("c-1", "p-2", "Ratón", "https://img.test/p.png", new BigDecimal("20.00"), new BigDecimal("15.50"), HOY),
                Alerta.disponibilidad("c-2", "p-1", "Teclado", "https://img.test/p.png", HOY)));

        List<Alerta> delCliente = alertasDe("c-1");

        assertEquals(2, delCliente.size());
        Alerta reciente = delCliente.get(0);
        assertNotNull(reciente.getId());
        assertEquals(TipoAlerta.BAJADA_PRECIO, reciente.getTipo());
        assertEquals(HOY, reciente.getFecha());
        assertEquals(0, new BigDecimal("20.00").compareTo(reciente.getDetalle().precioAnterior()));
        assertEquals(0, new BigDecimal("15.50").compareTo(reciente.getDetalle().precioNuevo()));
        assertEquals(TipoAlerta.DISPONIBILIDAD, delCliente.get(1).getTipo());
        assertEquals(1, alertasDe("c-2").size());
        assertTrue(alertasDe("c-3").isEmpty());
    }

    @Test
    @DisplayName("HU529-CP15: la alerta se guarda con tipo, cliente, producto, fecha, leída y fecha de creación, y los precios como número")
    void guardaLosCamposDelEsquema() {
        adapter.guardarTodas(List.of(
                Alerta.bajadaDePrecio("c-1", "p-2", "Ratón", "https://img.test/p.png", new BigDecimal("20.00"), new BigDecimal("15.50"), HOY)));

        Document guardado = mongoTemplate.getCollection("alertas").find().first();

        assertNotNull(guardado);
        assertEquals("c-1", guardado.getString("clienteId"));
        assertEquals("p-2", guardado.getString("productoId"));
        assertEquals("https://img.test/p.png", guardado.getString("imagenProducto"));
        assertEquals("BAJADA_PRECIO", guardado.getString("tipo"));
        assertEquals(false, guardado.getBoolean("leida"));
        assertNotNull(guardado.getDate("fecha"));
        assertNotNull(guardado.getDate("createdAt"));
        assertTrue(guardado.get("precioNuevo") instanceof org.bson.types.Decimal128);
    }

    // Lectura de alertas (AB#531). PENDIENTE DE CONFIRMAR CON EL EQUIPO: caso HU531-CP04, propuesto.
    @Test
    @DisplayName("HU531-CP04: una alerta se encuentra por su id solo con su cliente; con otro cliente o un id que no existe, no")
    void buscaUnaAlertaPorIdYCliente() {
        adapter.guardarTodas(List.of(Alerta.disponibilidad("c-1", "p-1", "Teclado", "https://img.test/p.png", HOY)));
        String id = alertasDe("c-1").get(0).getId();

        assertTrue(adapter.buscarPorIdYCliente(id, "c-1").isPresent());
        assertTrue(adapter.buscarPorIdYCliente(id, "c-2").isEmpty());
        assertTrue(adapter.buscarPorIdYCliente("000000000000000000000000", "c-1").isEmpty());
    }

    @Test
    @DisplayName("HU531-CP04: guardar una alerta leída la actualiza sin duplicarla y conserva su fecha de creación")
    void guardarUnaAlertaLeidaLaActualiza() {
        adapter.guardarTodas(List.of(Alerta.disponibilidad("c-1", "p-1", "Teclado", "https://img.test/p.png", HOY)));
        Alerta nueva = alertasDe("c-1").get(0);
        Object creadaEl = mongoTemplate.getCollection("alertas").find().first().get("createdAt");

        Alerta guardada = adapter.guardar(nueva.marcarComoLeida());

        assertTrue(guardada.isLeida());
        assertEquals(nueva.getId(), guardada.getId());
        assertEquals(1, mongoTemplate.getCollection("alertas").countDocuments());
        Document documento = mongoTemplate.getCollection("alertas").find().first();
        assertNotNull(documento);
        assertEquals(true, documento.getBoolean("leida"));
        assertEquals(creadaEl, documento.get("createdAt"));
        assertEquals("Teclado", documento.getString("nombreProducto"));
    }

    // Eliminar (AB#532). PENDIENTE DE CONFIRMAR CON EL EQUIPO: caso HU532-CP03, propuesto.
    @Test
    @DisplayName("HU532-CP03: una alerta solo se elimina con su cliente; con otro cliente o un id que no existe no se borra nada")
    void eliminaUnaAlertaSoloConSuCliente() {
        adapter.guardarTodas(List.of(Alerta.disponibilidad("c-1", "p-1", "Teclado", "https://img.test/p.png", HOY),
                Alerta.disponibilidad("c-1", "p-2", "Ratón", "https://img.test/r.png", AYER)));
        String id = alertasDe("c-1").get(0).getId();

        assertFalse(adapter.eliminarPorIdYCliente(id, "c-2"));
        assertFalse(adapter.eliminarPorIdYCliente("000000000000000000000000", "c-1"));
        assertEquals(2, mongoTemplate.getCollection("alertas").countDocuments());

        assertTrue(adapter.eliminarPorIdYCliente(id, "c-1"));
        List<Alerta> quedan = alertasDe("c-1");
        assertEquals(1, quedan.size());
        assertEquals("p-2", quedan.get(0).getProductoId());
    }

    // Marcar todas como leídas (AB#530). PENDIENTE DE CONFIRMAR CON EL EQUIPO: caso HU530-CP26, propuesto.
    @Test
    @DisplayName("HU530-CP26: marcar todas como leídas cambia solo las no leídas de ese cliente, en una operación, y dice cuántas")
    void marcaTodasLasNoLeidasDeUnCliente() {
        adapter.guardarTodas(List.of(
                Alerta.disponibilidad("c-1", "p-1", "Teclado", "", HOY),
                Alerta.disponibilidad("c-1", "p-2", "Ratón", "", AYER),
                Alerta.disponibilidad("c-1", "p-3", "Monitor", "", AYER).marcarComoLeida(),
                Alerta.disponibilidad("c-2", "p-1", "Teclado", "", HOY)));

        assertEquals(2, adapter.marcarTodasComoLeidas("c-1"));

        assertTrue(alertasDe("c-1").stream().allMatch(Alerta::isLeida));
        assertFalse(alertasDe("c-2").get(0).isLeida());
        assertEquals(0, adapter.marcarTodasComoLeidas("c-1"));
        assertEquals(4, mongoTemplate.getCollection("alertas").countDocuments());
    }

    // Producto nuevo (AB#530). PENDIENTE DE CONFIRMAR CON EL EQUIPO: caso HU530-CP07, propuesto.
    @Test
    @DisplayName("HU530-CP07: se encuentran los clientes que ya tienen la alerta de ese tipo y ese producto, leída o no, sin repetir")
    void encuentraLosClientesQueYaTienenLaAlerta() {
        adapter.guardarTodas(List.of(
                Alerta.productoNuevo("c-1", "p-1", "Teclado", "", "cat-1", AYER),
                Alerta.productoNuevo("c-1", "p-1", "Teclado", "", "cat-1", HOY),
                Alerta.productoNuevo("c-2", "p-1", "Teclado", "", "cat-1", HOY).marcarComoLeida(),
                Alerta.productoNuevo("c-3", "p-2", "Ratón", "", "cat-1", HOY),
                Alerta.disponibilidad("c-4", "p-1", "Teclado", "", HOY)));

        assertEquals(Set.of("c-1", "c-2"), adapter.clientesConAlerta("p-1", TipoAlerta.PRODUCTO_NUEVO));
        assertEquals(Set.of("c-4"), adapter.clientesConAlerta("p-1", TipoAlerta.DISPONIBILIDAD));
        assertTrue(adapter.clientesConAlerta("p-9", TipoAlerta.PRODUCTO_NUEVO).isEmpty());
    }

    @Test
    @DisplayName("HU529-CP34: se encuentran los clientes con la alerta de ese tipo y ese producto sin leer; las leídas no cuentan")
    void encuentraLosClientesConLaAlertaSinLeer() {
        adapter.guardarTodas(List.of(
                Alerta.disponibilidad("c-1", "p-1", "Teclado", "", AYER),
                Alerta.disponibilidad("c-1", "p-1", "Teclado", "", HOY),
                Alerta.disponibilidad("c-2", "p-1", "Teclado", "", HOY).marcarComoLeida(),
                Alerta.disponibilidad("c-3", "p-2", "Ratón", "", HOY),
                Alerta.productoNuevo("c-4", "p-1", "Teclado", "", "cat-1", HOY)));

        assertEquals(Set.of("c-1"), adapter.clientesConAlertaSinLeer("p-1", TipoAlerta.DISPONIBILIDAD));
        assertTrue(adapter.clientesConAlertaSinLeer("p-9", TipoAlerta.DISPONIBILIDAD).isEmpty());
    }

    @Test
    @DisplayName("HU530-CP07: buscar quién tiene ya la alerta de un producto usa el índice por producto y tipo")
    void buscarQuienTieneLaAlertaUsaElIndice() {
        Document explicacion = mongoTemplate.getCollection("alertas")
                .find(new Document("productoId", "p-1").append("tipo", "PRODUCTO_NUEVO")).explain();

        assertTrue(explicacion.toJson().contains("IXSCAN"), explicacion.toJson());
    }
}
