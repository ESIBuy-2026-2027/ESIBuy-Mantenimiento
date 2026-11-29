package es.uclm.esibuy.backend.estadisticas.infrastructure.adapter.in.web;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import es.uclm.esibuy.backend.estadisticas.application.port.in.EstadisticasAdministradorResultado;
import es.uclm.esibuy.backend.estadisticas.application.port.in.EstadisticasAdministradorResultado.ProductoMasVendidoAdmin;
import es.uclm.esibuy.backend.estadisticas.application.port.in.EstadisticasAdministradorResultado.ProductoMejorValoradoAdmin;
import es.uclm.esibuy.backend.estadisticas.application.port.in.EstadisticasAdministradorResultado.ProductoStockEnAlerta;
import es.uclm.esibuy.backend.estadisticas.domain.model.DistribucionValoracion;
import es.uclm.esibuy.backend.estadisticas.domain.model.EvolucionVentaAdministrador;

/** Contrato de GET /api/admin/statistics con indicadores, gráficos y rankings globales. */
public record EstadisticasAdministradorResponse(List<ProductoMasVendido> productosMasVendidos,
        List<ProductoMejorValorado> productosMejorValorados, List<VendedorMejorValorado> vendedoresMejorValorados,
        Ventas ventas, Valoraciones valoraciones, Stock stock) {

    public record ProductoMasVendido(String productoId, String nombre, String imagen, int unidades,
            BigDecimal ingresos, String nombreVendedor) {
    }

    public record ProductoMejorValorado(String productoId, String nombre, String imagen, double media,
            int numeroValoraciones, String nombreVendedor) {
    }

    public record VendedorMejorValorado(String vendedorId, String nombreComercial, double media,
            int numeroValoraciones) {
    }

    public record Ventas(int pedidos, int unidadesVendidas, BigDecimal ingresos, List<EvolucionVenta> evolucion) {
    }

    public record EvolucionVenta(LocalDate fecha, int pedidos, int unidades, BigDecimal ingresos) {
    }

    public record Valoraciones(Double media, int total, List<Puntuacion> distribucion) {
    }

    public record Puntuacion(int puntuacion, int numero, double porcentaje) {
    }

    public record Stock(int productos, int sinStock, int stockBajo, int noDisponibles,
            List<ProductoEnAlertaStock> productosConStockBajo, List<ProductoEnAlertaStock> productosSinStock) {
    }

    public record ProductoEnAlertaStock(String productoId, String nombre, String nombreVendedor, int stock) {
    }

    public static EstadisticasAdministradorResponse desde(EstadisticasAdministradorResultado resultado) {
        List<ProductoMasVendido> productosMasVendidos = resultado.productosMasVendidos().stream()
                .map(EstadisticasAdministradorResponse::productoMasVendido)
                .toList();
        List<ProductoMejorValorado> productos = resultado.productosMejorValorados().stream()
                .map(EstadisticasAdministradorResponse::productoMejorValorado)
                .toList();
        List<VendedorMejorValorado> vendedores = resultado.vendedoresMejorValorados().stream()
                .map(vendedor -> new VendedorMejorValorado(vendedor.vendedorId(), vendedor.nombreComercial(),
                        vendedor.media(), vendedor.numeroValoraciones()))
                .toList();
        List<EvolucionVenta> evolucion = resultado.evolucionVentas().stream()
                .map(EstadisticasAdministradorResponse::evolucionVenta)
                .toList();
        List<Puntuacion> distribucion = resultado.distribucionValoraciones().stream()
                .map(EstadisticasAdministradorResponse::puntuacion)
                .toList();
        List<ProductoEnAlertaStock> productosStockBajo = resultado.productosStockBajo().stream()
                .map(EstadisticasAdministradorResponse::productoEnAlertaStock)
                .toList();
        List<ProductoEnAlertaStock> productosSinStock = resultado.productosSinStock().stream()
                .map(EstadisticasAdministradorResponse::productoEnAlertaStock)
                .toList();
        return new EstadisticasAdministradorResponse(productosMasVendidos, productos, vendedores,
                new Ventas(resultado.pedidos(), resultado.unidadesVendidas(), resultado.ingresos(), evolucion),
                new Valoraciones(resultado.valoracionMedia(), resultado.numeroValoraciones(), distribucion),
                new Stock(resultado.productos(), resultado.sinStock(), resultado.stockBajo(),
                        resultado.noDisponibles(), productosStockBajo, productosSinStock));
    }

    private static ProductoMasVendido productoMasVendido(ProductoMasVendidoAdmin producto) {
        return new ProductoMasVendido(producto.productoId(), producto.nombre(), producto.imagen(), producto.unidades(),
                producto.ingresos(), producto.nombreVendedor());
    }

    private static ProductoMejorValorado productoMejorValorado(ProductoMejorValoradoAdmin producto) {
        return new ProductoMejorValorado(producto.productoId(), producto.nombre(), producto.imagen(), producto.media(),
                producto.numeroValoraciones(), producto.nombreVendedor());
    }

    private static EvolucionVenta evolucionVenta(EvolucionVentaAdministrador punto) {
        return new EvolucionVenta(punto.fecha(), punto.pedidos(), punto.unidades(), punto.ingresos());
    }

    private static Puntuacion puntuacion(DistribucionValoracion frecuencia) {
        return new Puntuacion(frecuencia.puntuacion(), frecuencia.numero(), frecuencia.porcentaje());
    }

    private static ProductoEnAlertaStock productoEnAlertaStock(ProductoStockEnAlerta producto) {
        return new ProductoEnAlertaStock(producto.productoId(), producto.nombre(), producto.nombreVendedor(),
                producto.stock());
    }
}
