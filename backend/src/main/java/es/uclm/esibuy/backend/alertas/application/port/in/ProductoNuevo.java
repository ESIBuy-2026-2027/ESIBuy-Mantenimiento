package es.uclm.esibuy.backend.alertas.application.port.in;

/**
 * Producto que acaba de activarse (al crearlo activo o al activarlo después) y que puede interesar a los clientes que
 * tienen su categoría como favorita (AB#530). Lo envía el módulo de productos sin pasar su dominio.
 *
 * @param productoId id del producto
 * @param nombreProducto nombre del producto, para mostrar la alerta aunque el producto se elimine después
 * @param imagenProducto imagen del producto (URL o ruta del catálogo; vacía si no tiene), por lo mismo
 * @param categoriaId categoría del producto
 * @param vendedorId vendedor del producto, que no recibe la alerta de su propio producto
 */
public record ProductoNuevo(String productoId, String nombreProducto, String imagenProducto, String categoriaId,
        String vendedorId) {
}
