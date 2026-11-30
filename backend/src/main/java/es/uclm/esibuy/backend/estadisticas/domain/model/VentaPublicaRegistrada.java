package es.uclm.esibuy.backend.estadisticas.domain.model;

/** Unidades vendidas de un producto, sin los importes de la venta. */
public record VentaPublicaRegistrada(String productoId, String nombreProducto, int unidades) {
}
