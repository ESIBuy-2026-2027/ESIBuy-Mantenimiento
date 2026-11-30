package es.uclm.esibuy.backend.estadisticas.infrastructure.adapter.out.productos;

import java.util.List;

import es.uclm.esibuy.backend.estadisticas.application.port.out.ProductosPublicosPort;
import es.uclm.esibuy.backend.estadisticas.domain.model.ProductoPublicoRanking;
import es.uclm.esibuy.backend.productos.application.port.in.CatalogoProductosUseCase;

/** Adaptador de salida hacia el catálogo público de productos. */
public class ProductosPublicosAdapter implements ProductosPublicosPort {

    private final CatalogoProductosUseCase catalogoProductos;

    public ProductosPublicosAdapter(CatalogoProductosUseCase catalogoProductos) {
        this.catalogoProductos = catalogoProductos;
    }

    @Override
    public List<ProductoPublicoRanking> consultar() {
        return catalogoProductos.buscarDisponiblesParaRanking().stream()
                .map(producto -> new ProductoPublicoRanking(
                        producto.productoId(), producto.nombre(), producto.imagen()))
                .toList();
    }
}
