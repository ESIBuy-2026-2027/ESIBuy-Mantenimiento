package es.uclm.esibuy.backend.estadisticas.application.port.in;

import java.math.BigDecimal;
import java.util.List;

import es.uclm.esibuy.backend.estadisticas.domain.model.DistribucionValoracion;
import es.uclm.esibuy.backend.estadisticas.domain.model.EvolucionVentaAdministrador;

/** Resultado de aplicación con los nombres comerciales resueltos para el ranking de vendedores. */
public record EstadisticasAdministradorResultado(List<ProductoMasVendidoAdmin> productosMasVendidos,
        List<ProductoMejorValoradoAdmin> productosMejorValorados, List<VendedorMejorValorado> vendedoresMejorValorados,
        int pedidos, int unidadesVendidas, BigDecimal ingresos, List<EvolucionVentaAdministrador> evolucionVentas,
        Double valoracionMedia, int numeroValoraciones, List<DistribucionValoracion> distribucionValoraciones,
        int productos, int sinStock, int stockBajo, int noDisponibles,
        List<ProductoStockEnAlerta> productosStockBajo, List<ProductoStockEnAlerta> productosSinStock) {

    public EstadisticasAdministradorResultado(List<ProductoMasVendidoAdmin> productosMasVendidos,
            List<ProductoMejorValoradoAdmin> productosMejorValorados,
            List<VendedorMejorValorado> vendedoresMejorValorados) {
        this(productosMasVendidos, productosMejorValorados, vendedoresMejorValorados, 0, 0, BigDecimal.ZERO,
                List.of(), null, 0,
                List.of(new DistribucionValoracion(1, 0, 0), new DistribucionValoracion(2, 0, 0),
                        new DistribucionValoracion(3, 0, 0), new DistribucionValoracion(4, 0, 0),
                        new DistribucionValoracion(5, 0, 0)), 0, 0, 0, 0, List.of(), List.of());
    }

    public record VendedorMejorValorado(String vendedorId, String nombreComercial, double media,
            int numeroValoraciones) {
    }

    public record ProductoMasVendidoAdmin(String productoId, String nombre, String imagen, int unidades,
            BigDecimal ingresos, String nombreVendedor) {
    }

    public record ProductoMejorValoradoAdmin(String productoId, String nombre, String imagen, double media,
            int numeroValoraciones, String nombreVendedor) {
    }

    public record ProductoStockEnAlerta(String productoId, String nombre, String nombreVendedor, int stock) {
    }
}
