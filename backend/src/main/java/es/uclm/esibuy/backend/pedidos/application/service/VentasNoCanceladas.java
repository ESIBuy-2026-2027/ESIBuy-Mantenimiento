package es.uclm.esibuy.backend.pedidos.application.service;

import java.util.List;

import es.uclm.esibuy.backend.pedidos.application.port.in.VentaProducto;
import es.uclm.esibuy.backend.pedidos.application.port.out.PedidoRepositoryPort;
import es.uclm.esibuy.backend.pedidos.domain.model.EstadoPedido;

final class VentasNoCanceladas {

    private VentasNoCanceladas() {
    }

    static List<VentaProducto> consultar(PedidoRepositoryPort pedidos) {
        return pedidos.buscarTodos().stream()
                .filter(pedido -> pedido.getEstado() != EstadoPedido.CANCELADO)
                .flatMap(pedido -> pedido.getLineas().stream().map(linea -> new VentaProducto(pedido.getId(),
                        linea.productoId(), linea.nombreProducto(), linea.cantidad(), linea.subtotal(),
                        pedido.getCreatedAt())))
                .toList();
    }
}
