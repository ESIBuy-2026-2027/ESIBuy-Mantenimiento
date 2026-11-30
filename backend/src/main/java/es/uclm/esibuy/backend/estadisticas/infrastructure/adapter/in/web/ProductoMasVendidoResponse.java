package es.uclm.esibuy.backend.estadisticas.infrastructure.adapter.in.web;

import es.uclm.esibuy.backend.estadisticas.application.port.in.ProductosMasVendidosUseCase.ProductoMasVendido;

public record ProductoMasVendidoResponse(String productoId, String nombre, String imagen, int unidades) {

    static ProductoMasVendidoResponse desde(ProductoMasVendido producto) {
        return new ProductoMasVendidoResponse(producto.productoId(), producto.nombre(), producto.imagen(),
                producto.unidades());
    }
}
