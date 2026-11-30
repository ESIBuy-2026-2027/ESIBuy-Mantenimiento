package es.uclm.esibuy.backend.alertas.domain.model;

import java.math.BigDecimal;

/**
 * Datos del producto en el momento de la alerta, para poder mostrarla aunque el producto cambie o se elimine (el
 * borrado de productos es físico). Todos son opcionales: los precios solo los lleva una bajada de precio y la categoría
 * solo un producto nuevo (AB#530), porque es la categoría favorita por la que se avisó.
 */
public record DetalleAlerta(String nombreProducto, String imagenProducto, BigDecimal precioAnterior,
        BigDecimal precioNuevo, String categoriaId) {

    /** Detalle sin categoría: el de las alertas de bajada de precio y de disponibilidad (AB#529). */
    public DetalleAlerta(String nombreProducto, String imagenProducto, BigDecimal precioAnterior,
            BigDecimal precioNuevo) {
        this(nombreProducto, imagenProducto, precioAnterior, precioNuevo, null);
    }

    public static DetalleAlerta vacio() {
        return new DetalleAlerta(null, null, null, null, null);
    }
}
