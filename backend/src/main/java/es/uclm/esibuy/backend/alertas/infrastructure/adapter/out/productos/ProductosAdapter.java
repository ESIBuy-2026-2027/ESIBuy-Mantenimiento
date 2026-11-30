package es.uclm.esibuy.backend.alertas.infrastructure.adapter.out.productos;

import java.math.BigDecimal;
import java.util.Optional;

import es.uclm.esibuy.backend.alertas.application.port.out.ProductosPort;
import es.uclm.esibuy.backend.productos.application.port.in.CatalogoProductosUseCase;
import es.uclm.esibuy.backend.productos.application.port.in.ResumenProducto;

/** Adaptador de salida que pregunta al módulo de productos por su puerto de entrada, sin usar su dominio (AB#530). */
public class ProductosAdapter implements ProductosPort {

    private final CatalogoProductosUseCase catalogo;

    public ProductosAdapter(CatalogoProductosUseCase catalogo) {
        this.catalogo = catalogo;
    }

    @Override
    public Optional<BigDecimal> precioSiDisponible(String productoId, boolean clientePremium) {
        return catalogo.consultarResumen(productoId, clientePremium)
                .filter(ResumenProducto::disponible)
                .map(ResumenProducto::precioFinal);
    }
}
