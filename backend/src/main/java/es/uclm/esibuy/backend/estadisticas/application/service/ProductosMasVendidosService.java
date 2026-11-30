package es.uclm.esibuy.backend.estadisticas.application.service;

import java.util.List;

import org.springframework.security.access.prepost.PreAuthorize;

import es.uclm.esibuy.backend.estadisticas.application.port.in.ProductosMasVendidosUseCase;
import es.uclm.esibuy.backend.estadisticas.application.port.in.ProductosMasVendidosUseCase.ProductoMasVendido;
import es.uclm.esibuy.backend.estadisticas.application.port.out.ProductosPublicosPort;
import es.uclm.esibuy.backend.estadisticas.application.port.out.VentasPublicasPort;
import es.uclm.esibuy.backend.estadisticas.domain.model.EstadisticasAdministrador;
import es.uclm.esibuy.backend.shared.seguridad.Permisos;

/** Publica el ranking de ventas sin exponer los datos comerciales de las estadísticas de administrador. */
public class ProductosMasVendidosService implements ProductosMasVendidosUseCase {

    private final VentasPublicasPort ventas;
    private final ProductosPublicosPort productos;

    public ProductosMasVendidosService(VentasPublicasPort ventas, ProductosPublicosPort productos) {
        this.ventas = ventas;
        this.productos = productos;
    }

    @PreAuthorize(Permisos.PUBLICO)
    @Override
    public List<ProductoMasVendido> consultar() {
        return EstadisticasAdministrador.calcularProductosMasVendidosPublicos(ventas.consultar(), productos.consultar()).stream()
                .map(producto -> new ProductoMasVendido(producto.productoId(), producto.nombre(), producto.imagen(),
                        producto.unidades()))
                .toList();
    }
}
