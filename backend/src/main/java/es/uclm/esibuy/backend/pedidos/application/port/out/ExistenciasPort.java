package es.uclm.esibuy.backend.pedidos.application.port.out;

/** Lo que pedidos necesita del módulo de productos: descontar existencias y reponerlas si algo falla. */
public interface ExistenciasPort {

    // Devuelve false si no se puede comprar: puede faltar stock o estar el producto no disponible.
    boolean descontar(String productoId, int cantidad);

    // Devuelve las unidades de un pedido cancelado (puede avisar de que el producto vuelve a estar disponible)
    void reponer(String productoId, int cantidad);

    // Devuelve las unidades descontadas por una compra que no ha llegado a crearse, sin avisar a nadie
    void deshacerDescuento(String productoId, int cantidad);
}
