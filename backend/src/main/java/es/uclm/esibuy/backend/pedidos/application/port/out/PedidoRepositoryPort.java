package es.uclm.esibuy.backend.pedidos.application.port.out;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import es.uclm.esibuy.backend.pedidos.domain.model.Pedido;

/** Persistencia de los pedidos. */
public interface PedidoRepositoryPort {

    // Devuelve el pedido guardado, con el id que le ha asignado la base de datos
    Pedido guardar(Pedido pedido);

    // Si el cliente tiene algún pedido entregado que contenga el producto
    boolean existeEntregadoConProducto(String clienteId, String productoId);

    // Los pedidos del cliente, con el más reciente primero
    List<Pedido> buscarPorCliente(String clienteId);

    Optional<Pedido> buscarPorId(String id);

    List<Pedido> buscarPorVendedor(String vendedorId);

    default List<Pedido> buscarPorVendedor(String vendedorId, Instant desde, Instant hasta) {
        return buscarPorVendedor(vendedorId).stream()
                .filter(pedido -> pedido.getCreatedAt() != null
                        && !pedido.getCreatedAt().isBefore(desde)
                        && pedido.getCreatedAt().isBefore(hasta))
                .toList();
    }

    List<Pedido> buscarTodos();
}
