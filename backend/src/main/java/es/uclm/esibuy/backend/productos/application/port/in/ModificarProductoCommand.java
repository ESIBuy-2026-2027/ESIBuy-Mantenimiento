package es.uclm.esibuy.backend.productos.application.port.in;

import java.math.BigDecimal;

import es.uclm.esibuy.backend.productos.domain.model.Descuento;

/**
 * Datos para modificar un producto propio (HU34). El vendedor se identifica por el correo de la sesión; el id y el
 * vendedor del producto no se modifican. {@code stockEsperado} es el stock que vio el vendedor al abrir el formulario:
 * si al guardar es otro (p. ej. por una compra), no se guarda, para no recuperar stock ya vendido. Opcional: sin él
 * (nulo) se guarda como antes.
 */
public record ModificarProductoCommand(
        String emailVendedor,
        String productoId,
        String nombre,
        String descripcion,
        BigDecimal precio,
        int stock,
        String categoriaId,
        String imagen,
        boolean disponible,
        Descuento descuento,
        Descuento descuentoPremium,
        Integer stockEsperado
) {
}
