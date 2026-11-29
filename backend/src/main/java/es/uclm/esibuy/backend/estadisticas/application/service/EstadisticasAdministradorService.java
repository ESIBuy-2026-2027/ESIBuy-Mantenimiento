package es.uclm.esibuy.backend.estadisticas.application.service;

import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.security.access.prepost.PreAuthorize;

import es.uclm.esibuy.backend.estadisticas.application.port.in.EstadisticasAdministradorResultado;
import es.uclm.esibuy.backend.estadisticas.application.port.in.EstadisticasAdministradorResultado.ProductoMasVendidoAdmin;
import es.uclm.esibuy.backend.estadisticas.application.port.in.EstadisticasAdministradorResultado.ProductoMejorValoradoAdmin;
import es.uclm.esibuy.backend.estadisticas.application.port.in.EstadisticasAdministradorResultado.ProductoStockEnAlerta;
import es.uclm.esibuy.backend.estadisticas.application.port.in.EstadisticasAdministradorUseCase;
import es.uclm.esibuy.backend.estadisticas.application.port.out.NombreComercialVendedorPort;
import es.uclm.esibuy.backend.estadisticas.application.port.out.ProductosPlataformaPort;
import es.uclm.esibuy.backend.estadisticas.application.port.out.VentasPlataformaPort;
import es.uclm.esibuy.backend.estadisticas.application.port.out.ValoracionesPlataformaPort;
import es.uclm.esibuy.backend.estadisticas.domain.model.EstadisticasAdministrador;
import es.uclm.esibuy.backend.estadisticas.domain.model.ProductoInventariado;
import es.uclm.esibuy.backend.shared.seguridad.Permisos;

/** Reúne las ventas y valoraciones globales y calcula los rankings para el administrador. */
public class EstadisticasAdministradorService implements EstadisticasAdministradorUseCase {

    private final VentasPlataformaPort ventas;
    private final ProductosPlataformaPort productos;
    private final NombreComercialVendedorPort nombresVendedores;
    private final ValoracionesPlataformaPort valoraciones;
    private final Clock clock;

    public EstadisticasAdministradorService(VentasPlataformaPort ventas, ProductosPlataformaPort productos,
            NombreComercialVendedorPort nombresVendedores, ValoracionesPlataformaPort valoraciones, Clock clock) {
        this.ventas = ventas;
        this.productos = productos;
        this.nombresVendedores = nombresVendedores;
        this.valoraciones = valoraciones;
        this.clock = clock;
    }

    @PreAuthorize(Permisos.SOLO_ADMINISTRADOR)
    @Override
    public EstadisticasAdministradorResultado consultar(ZoneId zonaHoraria) {
        var productosPlataforma = productos.consultar();
        var resumenValoraciones = valoraciones.consultar(
                productosPlataforma.stream().map(producto -> producto.productoId()).toList());
        EstadisticasAdministrador estadisticas = EstadisticasAdministrador.calcular(ventas.consultar(),
                productosPlataforma, resumenValoraciones, LocalDate.now(clock.withZone(zonaHoraria)), zonaHoraria);
        Map<String, String> vendedorPorProducto = new HashMap<>();
        productosPlataforma.forEach(producto -> vendedorPorProducto.put(producto.productoId(), producto.vendedorId()));
        Map<String, String> nombrePorVendedor = new HashMap<>();
        List<ProductoMasVendidoAdmin> productosMasVendidos = estadisticas.productosMasVendidos().stream()
                .map(producto -> new ProductoMasVendidoAdmin(producto.productoId(), producto.nombre(),
                        producto.imagen(), producto.unidades(), producto.ingresos(),
                        nombreVendedorDeProducto(producto.productoId(), vendedorPorProducto, nombrePorVendedor)))
                .toList();
        List<ProductoMejorValoradoAdmin> productosMejorValorados = estadisticas.productosMejorValorados().stream()
                .map(producto -> new ProductoMejorValoradoAdmin(producto.productoId(), producto.nombre(),
                        producto.imagen(), producto.media(), producto.numero(),
                        nombreVendedorDeProducto(producto.productoId(), vendedorPorProducto, nombrePorVendedor)))
                .toList();
        List<EstadisticasAdministradorResultado.VendedorMejorValorado> vendedores = estadisticas
                .vendedoresMejorValorados().stream()
                .map(vendedor -> new EstadisticasAdministradorResultado.VendedorMejorValorado(
                        vendedor.vendedorId(), nombreVendedor(vendedor.vendedorId(), nombrePorVendedor),
                        vendedor.media(), vendedor.numeroValoraciones()))
                .toList();
        List<ProductoStockEnAlerta> productosStockBajo = productosEnAlertaStock(
                estadisticas.productosStockBajo(), vendedorPorProducto, nombrePorVendedor);
        List<ProductoStockEnAlerta> productosSinStock = productosEnAlertaStock(
                estadisticas.productosSinStock(), vendedorPorProducto, nombrePorVendedor);
        return new EstadisticasAdministradorResultado(productosMasVendidos,
                productosMejorValorados, vendedores, estadisticas.pedidos(),
                estadisticas.unidadesVendidas(), estadisticas.ingresos(), estadisticas.evolucionVentas(),
                estadisticas.valoracionMedia(), estadisticas.numeroValoraciones(),
                estadisticas.distribucionValoraciones(), estadisticas.productos(), estadisticas.sinStock(),
                estadisticas.stockBajo(), estadisticas.noDisponibles(), productosStockBajo, productosSinStock);
    }

    private List<ProductoStockEnAlerta> productosEnAlertaStock(List<ProductoInventariado> productos,
            Map<String, String> vendedorPorProducto, Map<String, String> nombrePorVendedor) {
        return productos.stream()
                .map(producto -> {
                    String vendedorId = vendedorPorProducto.get(producto.productoId());
                    if (vendedorId == null) {
                        throw new IllegalStateException(
                                "No se encontró el vendedor del producto " + producto.productoId());
                    }
                    return new ProductoStockEnAlerta(producto.productoId(), producto.nombre(),
                            nombreVendedor(vendedorId, nombrePorVendedor), producto.stock());
                })
                .toList();
    }

    private String nombreVendedor(String vendedorId, Map<String, String> nombrePorVendedor) {
        return nombrePorVendedor.computeIfAbsent(vendedorId, nombresVendedores::consultar);
    }

    private String nombreVendedorDeProducto(String productoId, Map<String, String> vendedorPorProducto,
            Map<String, String> nombrePorVendedor) {
        String vendedorId = vendedorPorProducto.get(productoId);
        return vendedorId == null ? "Vendedor no disponible" : nombreVendedor(vendedorId, nombrePorVendedor);
    }
}
