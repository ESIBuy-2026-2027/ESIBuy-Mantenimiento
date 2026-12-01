package es.uclm.esibuy.backend.pedidos.application.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import es.uclm.esibuy.backend.pedidos.application.port.in.RealizarPedidoCommand;
import es.uclm.esibuy.backend.pedidos.application.port.out.CarritoPort;
import es.uclm.esibuy.backend.pedidos.application.port.out.ClienteEnSesionPort;
import es.uclm.esibuy.backend.pedidos.application.port.out.CompraProveedor;
import es.uclm.esibuy.backend.pedidos.application.port.out.ContadorPedidosPort;
import es.uclm.esibuy.backend.pedidos.application.port.out.ExistenciasPort;
import es.uclm.esibuy.backend.pedidos.application.port.out.MetodoPagoPedido;
import es.uclm.esibuy.backend.pedidos.application.port.out.PagoPort;
import es.uclm.esibuy.backend.pedidos.application.port.out.PedidoRepositoryPort;
import es.uclm.esibuy.backend.pedidos.domain.exception.CarritoSinProductosDelProveedorException;
import es.uclm.esibuy.backend.pedidos.domain.exception.DireccionNoValidaException;
import es.uclm.esibuy.backend.pedidos.domain.exception.MetodoPagoNoValidoException;
import es.uclm.esibuy.backend.pedidos.domain.exception.PagoRechazadoException;
import es.uclm.esibuy.backend.pedidos.domain.exception.StockInsuficientePedidoException;
import es.uclm.esibuy.backend.pedidos.domain.exception.TotalNoCoincideException;
import es.uclm.esibuy.backend.pedidos.domain.model.DireccionEnvioPedido;
import es.uclm.esibuy.backend.pedidos.domain.model.EstadoPedido;
import es.uclm.esibuy.backend.pedidos.domain.model.LineaPedido;
import es.uclm.esibuy.backend.pedidos.domain.model.Pedido;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

// Sin Spring: los puertos de salida se sustituyen por dobles de prueba (clases internas de este test)
class RealizacionPedidoServiceTest {

    private static final String EMAIL = "cliente@esibuy.test";
    private static final Instant AHORA = Instant.parse("2026-10-29T10:00:00Z");
    private static final DireccionEnvioPedido DIRECCION = new DireccionEnvioPedido("Carlos Cliente",
            "Calle Mayor 1", null, "13001", "Ciudad Real", "Ciudad Real", "611222333");

    private static final MetodoPagoPedido METODO_PAGO = new MetodoPagoPedido("TARJETA", "•••• 4242");

    private final PedidosEnMemoria pedidos = new PedidosEnMemoria();
    private final CarritoFijo carrito = new CarritoFijo();
    private final StockEnMemoria stock = new StockEnMemoria();
    private final ContadorEnMemoria contador = new ContadorEnMemoria();
    private final PagoEnMemoria pago = new PagoEnMemoria();
    // El método de pago mp-1 y la dirección d-1 son del cliente (MetodosPagoPort y
    // DireccionesPort)
    private final RealizacionPedidoService servicio = new RealizacionPedidoService(
            new DependenciasRealizacionPedido(
                    pedidos,
                    new ClienteFijo(),
                    carrito,
                    (email, metodoId) -> "mp-1".equals(metodoId)
                            ? Optional.of(METODO_PAGO)
                            : Optional.empty(),
                    (email, direccionId) -> "d-1".equals(direccionId)
                            ? Optional.of(DIRECCION)
                            : Optional.empty(),
                    stock,
                    pago,
                    contador,
                    Clock.fixed(AHORA, ZoneOffset.UTC)));

    RealizacionPedidoServiceTest() {
        // TecnoVera (u-2): dos auriculares y un teclado; Otero (u-99): un smartwatch
        carrito.compras.put("u-2", new CompraProveedor("u-2", "TecnoVera", List.of(
                new LineaPedido("p-1", "u-2", "Auriculares", 2, new BigDecimal("53.91")),
                new LineaPedido("p-2", "u-2", "Teclado", 1, new BigDecimal("89.50")))));
        carrito.compras.put("u-99", new CompraProveedor("u-99", "Otero", List.of(
                new LineaPedido("p-24", "u-99", "Smartwatch", 1, new BigDecimal("129.00")))));
        stock.unidades.putAll(Map.of("p-1", 10, "p-2", 1, "p-24", 5));
    }

    // El cliente confirma el total que ha visto: el del carrito de ese vendedor
    private RealizarPedidoCommand comando(String vendedorId, String direccionId, String metodoId) {
        CompraProveedor compra = carrito.compras.get(vendedorId);
        BigDecimal total = compra == null ? BigDecimal.ZERO : Pedido.totalDe(compra.lineas());
        return new RealizarPedidoCommand(EMAIL, vendedorId, direccionId, metodoId, total);
    }

    private Pedido realizar(String vendedorId) {
        return servicio.realizar(comando(vendedorId, "d-1", "mp-1"));
    }

    @Test
    @DisplayName("HU10-CP14: el pedido lleva solo los productos de su proveedor, con los precios del carrito")
    void elPedidoLlevaSoloLosProductosDeSuProveedor() {
        Pedido pedido = realizar("u-2");

        assertEquals("c-1", pedido.getClienteId());
        assertEquals("u-2", pedido.getVendedorId());
        assertEquals("TecnoVera", pedido.getNombreComercial());
        assertEquals(List.of("p-1", "p-2"), pedido.getLineas().stream().map(LineaPedido::productoId).toList());
        assertEquals(new BigDecimal("197.32"), pedido.getTotal());
        assertEquals(EstadoPedido.PAGADO, pedido.getEstado());
        assertEquals(AHORA, pedido.getCreatedAt());
        assertEquals(List.of(pedido), pedidos.guardados);
    }

    @Test
    @DisplayName("HU10-CP14: tras crear el pedido, sus productos salen del carrito y los del otro proveedor se quedan")
    void trasCrearElPedidoSusProductosSalenDelCarrito() {
        realizar("u-2");

        assertEquals(List.of("p-1", "p-2"), carrito.quitados);
    }

    @Test
    @DisplayName("HU10-CP13: cada pedido recibe el siguiente número del año en curso")
    void cadaPedidoRecibeElSiguienteNumeroDelAno() {
        Pedido primero = realizar("u-2");
        Pedido segundo = realizar("u-99");

        assertEquals("ESB-2026-000001", primero.getNumeroPedido().valor());
        assertEquals("ESB-2026-000002", segundo.getNumeroPedido().valor());
        assertEquals(List.of(2026, 2026), contador.anios);
    }

    @Test
    @DisplayName("HU10-CP15: crear el pedido descuenta del stock las unidades compradas")
    void crearElPedidoDescuentaElStock() {
        realizar("u-2");

        assertEquals(8, stock.unidades.get("p-1"));
        assertEquals(0, stock.unidades.get("p-2"));
        assertEquals(5, stock.unidades.get("p-24"));
    }

    @Test
    @DisplayName("HU10-CP15: si falta stock de un producto no se crea el pedido y se repone lo ya descontado")
    void siFaltaStockNoSeCreaElPedidoYSeRepone() {
        stock.unidades.put("p-2", 0);

        StockInsuficientePedidoException error = assertThrows(StockInsuficientePedidoException.class,
                () -> realizar("u-2"));

        assertEquals("p-2", error.getProductoId());
        assertEquals("Teclado", error.getNombreProducto());
        assertEquals(10, stock.unidades.get("p-1"));
        assertTrue(pedidos.guardados.isEmpty());
        assertTrue(carrito.quitados.isEmpty());
    }

    @Test
    @DisplayName("HU10-CP15: si no se puede guardar el pedido se repone todo el stock descontado")
    void siNoSePuedeGuardarSeReponeElStock() {
        pedidos.fallar = true;

        assertThrows(IllegalStateException.class, () -> realizar("u-2"));

        assertEquals(10, stock.unidades.get("p-1"));
        assertEquals(1, stock.unidades.get("p-2"));
        assertTrue(carrito.quitados.isEmpty());
    }

    @Test
    @DisplayName("HU10-CP16: el método de pago tiene que ser del cliente; si no, no se toca nada")
    void elMetodoDePagoTieneQueSerDelCliente() {
        RealizarPedidoCommand comando = comando("u-2", "d-1", "mp-ajeno");

        assertThrows(MetodoPagoNoValidoException.class,
                () -> servicio.realizar(comando));

        assertEquals(10, stock.unidades.get("p-1"));
        assertTrue(pedidos.guardados.isEmpty());
    }

    @Test
    @DisplayName("HU10-CP16: la dirección tiene que ser del cliente, y el pedido guarda una copia de sus datos")
    void laDireccionTieneQueSerDelClienteYSeCopia() {
        RealizarPedidoCommand comando = comando("u-2", "d-ajena", "mp-1");

        assertThrows(DireccionNoValidaException.class,
                () -> servicio.realizar(comando));

        assertTrue(pedidos.guardados.isEmpty());

        assertEquals(DIRECCION, realizar("u-2").getDireccionEnvio());
    }

    @Test
    @DisplayName("HU10-CP26: se cobra el total del pedido con el método de pago elegido")
    void seCobraElTotalConElMetodoElegido() {
        realizar("u-2");

        assertEquals(List.of(new Cobro(METODO_PAGO, new BigDecimal("197.32"))), pago.cobros);
        assertEquals(1, pedidos.guardados.size());
    }

    @Test
    @DisplayName("HU10-CP26: si el pago se rechaza no se crea el pedido, no se gasta número y el stock queda como estaba")
    void siElPagoSeRechazaNoSeConfirmaNiSeDescuentaStock() {
        pago.rechazar = true;

        assertThrows(PagoRechazadoException.class, () -> realizar("u-2"));

        assertEquals(10, stock.unidades.get("p-1"));
        assertEquals(1, stock.unidades.get("p-2"));
        assertTrue(pedidos.guardados.isEmpty());
        assertTrue(carrito.quitados.isEmpty());
        assertEquals(List.of(), contador.anios);
    }

    // p-2 tenía 1 unidad: el descuento lo deja agotado y devolverla no es que «vuelva a estar disponible»
    @Test
    @DisplayName("HU529-CP32: si la compra falla, el stock se devuelve deshaciendo el descuento, sin avisar a las alertas")
    void siLaCompraFallaElStockSeDevuelveSinAlertas() {
        pago.rechazar = true;

        assertThrows(PagoRechazadoException.class, () -> realizar("u-2"));

        assertEquals(1, stock.unidades.get("p-2"));
        assertEquals(0, stock.reposicionesConAlertas);
    }

    @Test
    @DisplayName("HU10-CP15: si una reposición falla se repone el resto y el error original no se pierde")
    void siUnaReposicionFallaSeReponeElResto() {
        pago.rechazar = true;
        stock.noReponibles.add("p-1");

        PagoRechazadoException error = assertThrows(PagoRechazadoException.class, () -> realizar("u-2"));

        assertEquals(1, stock.unidades.get("p-2"));
        assertEquals(1, error.getSuppressed().length);
    }

    @Test
    @DisplayName("HU10-CP27: si el total que vio el cliente no coincide con el real no se toca nada")
    void siElTotalNoCoincideNoSeTocaNada() {
        RealizarPedidoCommand comando = new RealizarPedidoCommand(EMAIL, "u-2", "d-1", "mp-1",
                new BigDecimal("100.00"));

        assertThrows(TotalNoCoincideException.class, () -> servicio.realizar(comando));

        assertEquals(10, stock.unidades.get("p-1"));
        assertTrue(pago.cobros.isEmpty());
        assertTrue(pedidos.guardados.isEmpty());
        assertEquals(List.of(), contador.anios);
    }

    @Test
    @DisplayName("HU10-CP27: el total se compara por valor, sin fijarse en los ceros de más (197.320 es 197.32)")
    void elTotalSeComparaPorValor() {
        RealizarPedidoCommand comando = new RealizarPedidoCommand(EMAIL, "u-2", "d-1", "mp-1",
                new BigDecimal("197.320"));

        assertEquals("ESB-2026-000001", servicio.realizar(comando).getNumeroPedido().valor());
    }

    @Test
    @DisplayName("HU10-CP17: sin productos de ese proveedor en el carrito no se crea el pedido")
    void sinProductosDelProveedorNoSeCreaElPedido() {
        assertThrows(CarritoSinProductosDelProveedorException.class, () -> realizar("u-sin-productos"));

        assertTrue(pedidos.guardados.isEmpty());
        assertEquals(List.of(), contador.anios);
    }

    private static final class ClienteFijo implements ClienteEnSesionPort {
        @Override
        public String idPorCorreo(String email) {
            return "c-1";
        }
    }

    private static final class CarritoFijo implements CarritoPort {
        private final Map<String, CompraProveedor> compras = new HashMap<>();
        private final List<String> quitados = new ArrayList<>();

        @Override
        public Optional<CompraProveedor> compraDelProveedor(String emailCliente, String vendedorId) {
            return Optional.ofNullable(compras.get(vendedorId));
        }

        @Override
        public void quitar(String emailCliente, List<String> productoIds) {
            quitados.addAll(productoIds);
        }
    }

    private record Cobro(MetodoPagoPedido metodo, BigDecimal importe) {
    }

    private static final class PagoEnMemoria implements PagoPort {
        private final List<Cobro> cobros = new ArrayList<>();
        private boolean rechazar;

        @Override
        public boolean cobrar(MetodoPagoPedido metodo, BigDecimal importe) {
            cobros.add(new Cobro(metodo, importe));
            return !rechazar;
        }
    }

    private static final class StockEnMemoria implements ExistenciasPort {
        private final Map<String, Integer> unidades = new HashMap<>();
        private final Set<String> noReponibles = new HashSet<>();
        private int reposicionesConAlertas;

        @Override
        public boolean descontar(String productoId, int cantidad) {
            int actual = unidades.get(productoId);
            if (actual < cantidad) {
                return false;
            }
            unidades.put(productoId, actual - cantidad);
            return true;
        }

        // Reponer es el de la cancelación de un pedido, que puede avisar a las alertas: aquí solo se cuenta
        @Override
        public void reponer(String productoId, int cantidad) {
            reposicionesConAlertas++;
            unidades.merge(productoId, cantidad, Integer::sum);
        }

        @Override
        public void deshacerDescuento(String productoId, int cantidad) {
            if (noReponibles.contains(productoId)) {
                throw new IllegalStateException("MongoDB no responde");
            }
            unidades.merge(productoId, cantidad, Integer::sum);
        }
    }

    private static final class ContadorEnMemoria implements ContadorPedidosPort {
        private final List<Integer> anios = new ArrayList<>();

        @Override
        public long siguiente(int anio) {
            anios.add(anio);
            return anios.size();
        }
    }

    private static final class PedidosEnMemoria implements PedidoRepositoryPort {
        private final List<Pedido> guardados = new ArrayList<>();
        private boolean fallar;

        @Override
        public Pedido guardar(Pedido pedido) {
            if (fallar) {
                throw new IllegalStateException("MongoDB no responde");
            }
            guardados.add(pedido);
            return pedido;
        }

        @Override
        public boolean existeEntregadoConProducto(String clienteId, String productoId) {
            throw new UnsupportedOperationException("Realizar un pedido no consulta compras");
        }

        @Override
        public List<Pedido> buscarPorCliente(String clienteId) {
            throw new UnsupportedOperationException("Realizar un pedido no consulta el historial");
        }

        @Override
        public Optional<Pedido> buscarPorId(String id) {
            throw new UnsupportedOperationException("Realizar un pedido no consulta el detalle");
        }

        @Override
        public List<Pedido> buscarPorVendedor(String vendedorId) {
            throw new UnsupportedOperationException("Realizar un pedido no busca por vendedor");
        }

        @Override
        public List<Pedido> buscarTodos() {
            throw new UnsupportedOperationException("Realizar un pedido no consulta todos los pedidos");
        }
    }
}
