package es.uclm.esibuy.backend.alertas.infrastructure.adapter.in.web;

import java.math.BigDecimal;
import java.time.Instant;

import es.uclm.esibuy.backend.alertas.application.port.in.AlertaConsultada;
import es.uclm.esibuy.backend.alertas.domain.model.Alerta;
import es.uclm.esibuy.backend.alertas.domain.model.DetalleAlerta;

/**
 * Una alerta en la API (AB#529): su tipo ({@code BAJADA_PRECIO}, {@code DISPONIBILIDAD} o {@code PRODUCTO_NUEVO}),
 * fecha, si está leída y el producto como era en ese momento, con su imagen. Los precios anterior y nuevo solo los
 * lleva una bajada de precio. Una de producto nuevo (AB#530) lleva además, leídos al consultar, el precio actual del
 * producto ({@code null} si ya no está disponible) y su categoría ({@code null} si ya no está activa).
 */
public record AlertaResponse(String id, String tipo, Instant fecha, boolean leida, Producto producto,
        Categoria categoria) {

    public record Producto(String id, String nombre, String imagen, BigDecimal precioAnterior,
            BigDecimal precioNuevo, BigDecimal precioActual) {
    }

    public record Categoria(String id, String nombre) {
    }

    static AlertaResponse de(AlertaConsultada consultada) {
        Alerta alerta = consultada.alerta();
        DetalleAlerta detalle = alerta.getDetalle();
        Categoria categoria = consultada.categoriaNombre() == null ? null
                : new Categoria(detalle.categoriaId(), consultada.categoriaNombre());
        return new AlertaResponse(alerta.getId(), alerta.getTipo().name(), alerta.getFecha(), alerta.isLeida(),
                new Producto(alerta.getProductoId(), detalle.nombreProducto(), detalle.imagenProducto(),
                        detalle.precioAnterior(), detalle.precioNuevo(), consultada.precioActual()),
                categoria);
    }

    // Al marcarla como leída (AB#531) no se vuelven a consultar el precio ni la categoría: el frontend ya los tiene
    static AlertaResponse de(Alerta alerta) {
        return de(AlertaConsultada.sinDatosActuales(alerta));
    }
}
