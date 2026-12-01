package es.uclm.esibuy.backend.productos.application.service;

import es.uclm.esibuy.backend.productos.application.port.in.ExistenciasProductosUseCase;
import es.uclm.esibuy.backend.productos.application.port.out.AlertasFavoritosPort;
import es.uclm.esibuy.backend.productos.application.port.out.ProductoRepositoryPort;
import es.uclm.esibuy.backend.productos.domain.exception.ProductoInvalidoException;
import org.springframework.security.access.prepost.PreAuthorize;
import es.uclm.esibuy.backend.shared.seguridad.Permisos;

/**
 * Descuenta y repone el stock de los productos que se compran (HU10). Que el stock no quede negativo lo garantiza
 * el repositorio con una operación atómica, aunque dos clientes compren a la vez. Al reponer, un producto agotado
 * puede volver a estar disponible: se avisa a las alertas de los favoritos (AB#529).
 */
public class ExistenciasProductosService implements ExistenciasProductosUseCase {

    private final ProductoRepositoryPort productoRepository;
    private final AlertasFavoritosPort alertas;

    public ExistenciasProductosService(ProductoRepositoryPort productoRepository, AlertasFavoritosPort alertas) {
        this.productoRepository = productoRepository;
        this.alertas = alertas;
    }

    @PreAuthorize(Permisos.SOLO_CLIENTE)
    @Override
    public boolean descontar(String productoId, int cantidad) {
        exigirCantidad(cantidad);
        return productoRepository.descontarStock(productoId, cantidad);
    }

    // Repone el cliente que cancela su pedido y el vendedor que cancela un pedido de sus productos (AB#529): la
    // propiedad del pedido la comprueba el módulo de pedidos antes de llamar
    @PreAuthorize(Permisos.CLIENTE_O_VENDEDOR)
    @Override
    public void reponer(String productoId, int cantidad) {
        exigirCantidad(cantidad);
        productoRepository.reponerStock(productoId, cantidad)
                .ifPresent(antes -> alertas.notificarCambio(antes, antes.conStockRepuesto(cantidad)));
    }

    // Lo usa la compensación de una compra fallida, que solo hace el cliente que compra. Sin alertas: si el descuento
    // dejó el producto agotado unos instantes, avisar de que «vuelve a estar disponible» sería una alerta falsa
    @PreAuthorize(Permisos.SOLO_CLIENTE)
    @Override
    public void deshacerDescuento(String productoId, int cantidad) {
        exigirCantidad(cantidad);
        productoRepository.reponerStock(productoId, cantidad);
    }

    private static void exigirCantidad(int cantidad) {
        if (cantidad < 1) {
            throw new ProductoInvalidoException("La cantidad debe ser al menos 1");
        }
    }
}
