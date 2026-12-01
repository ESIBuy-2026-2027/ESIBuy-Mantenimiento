package es.uclm.esibuy.backend.productos.application.port.in;

/**
 * Stock de los productos cuando se compran (HU10): el módulo de pedidos lo descuenta al crear un pedido, deshace el
 * descuento si el pedido no llega a crearse y lo repone si el pedido se cancela (AB#529).
 */
public interface ExistenciasProductosUseCase {

    /**
     * Quita {@code cantidad} unidades del stock en una sola operación, solo si hay bastantes.
     *
     * @return si se han descontado; si no había stock suficiente, el stock no cambia
     * @throws es.uclm.esibuy.backend.productos.domain.exception.ProductoInvalidoException si la cantidad es menor que 1
     */
    boolean descontar(String productoId, int cantidad);

    /**
     * Devuelve al stock las unidades de un pedido cancelado. Si el producto vuelve a poder comprarse, avisa a las
     * alertas de los favoritos (AB#529).
     */
    void reponer(String productoId, int cantidad);

    /**
     * Devuelve al stock unas unidades descontadas por una compra que no ha llegado a crearse (pago rechazado, falta de
     * stock en otra línea...). No avisa a las alertas: para los clientes el producto no ha dejado de estar disponible.
     */
    void deshacerDescuento(String productoId, int cantidad);
}
