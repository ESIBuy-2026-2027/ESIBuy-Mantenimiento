package es.uclm.esibuy.backend.estadisticas.domain.model;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

class EstadisticasAdministradorTest {

    private static final LocalDate HOY = LocalDate.of(2026, 10, 29);
    private static final ZoneOffset ZONA = ZoneOffset.UTC;
    private static final ResumenValoracionesPlataforma SIN_VALORACIONES =
            new ResumenValoracionesPlataforma(null, 0, List.of(
                    new DistribucionValoracion(1, 0, 0), new DistribucionValoracion(2, 0, 0),
                    new DistribucionValoracion(3, 0, 0), new DistribucionValoracion(4, 0, 0),
                    new DistribucionValoracion(5, 0, 0)));

    @Test
    @DisplayName("HU519-CP01: muestra los diez productos con más unidades vendidas")
    void muestraLosDiezProductosMasVendidos() {
        List<VentaRegistrada> ventas = new ArrayList<>(java.util.stream.IntStream.rangeClosed(1, 12)
                .mapToObj(numero -> new VentaRegistrada("o-" + numero, "p-" + numero, "Producto " + numero,
                        13 - numero, BigDecimal.valueOf(13 - numero)))
                .toList());
        ventas.add(new VentaRegistrada("o-13", "p-1", "Producto 1", 2, new BigDecimal("2")));

        EstadisticasAdministrador estadisticas = calcular(ventas, List.of());

        assertEquals(
                List.of("p-1", "p-2", "p-3", "p-4", "p-5", "p-6", "p-7", "p-8", "p-9", "p-10"),
                estadisticas.productosMasVendidos().stream().map(ProductoMasVendido::productoId).toList());
        assertEquals(14, estadisticas.productosMasVendidos().get(0).unidades());
    }

    @Test
    @DisplayName("HU520-CP01: ordena los productos por media y excluye los que no tienen valoraciones")
    void ordenaProductosMejorValoradosYExcluyeLosNoValorados() {
        List<ProductoValorado> productos = List.of(
                producto("p-1", "v-1", "Teclado", 4.5, 2),
                producto("p-2", "v-1", "Ratón", 4.9, 1),
                producto("p-3", "v-2", "Monitor", null, 0));

        EstadisticasAdministrador estadisticas = calcular(List.of(), productos);

        assertEquals(List.of("p-2", "p-1"),
                estadisticas.productosMejorValorados().stream().map(ValoracionProducto::productoId).toList());
    }

    @Test
    @DisplayName("HU521-CP01: pondera la media del vendedor por el número de valoraciones de sus productos")
    void ordenaVendedoresPorMediaPonderadaDeSusProductos() {
        List<ProductoValorado> productos = List.of(
                producto("p-1", "v-1", "Teclado", 5.0, 1),
                producto("p-2", "v-1", "Ratón", 3.0, 3),
                producto("p-3", "v-2", "Monitor", 4.0, 1),
                producto("p-4", "v-3", "Webcam", null, 0));

        EstadisticasAdministrador estadisticas = calcular(List.of(), productos);

        assertEquals(List.of("v-2", "v-1"),
                estadisticas.vendedoresMejorValorados().stream().map(VendedorMasValorado::vendedorId).toList());
        assertEquals(3.5, estadisticas.vendedoresMejorValorados().get(1).media(), 0.0001);
        assertEquals(4, estadisticas.vendedoresMejorValorados().get(1).numeroValoraciones());
    }

    @Test
    @DisplayName("HU546-CP06: agrega los KPI globales, la evolución de siete días y la imagen del producto")
    void calculaIndicadoresGlobalesYEvolucionDiaria() {
        List<VentaRegistrada> ventas = List.of(
                new VentaRegistrada("o-1", "p-1", "Teclado", 2, new BigDecimal("20.00"),
                        Instant.parse("2026-10-29T10:00:00Z")),
                new VentaRegistrada("o-1", "p-2", "Ratón", 1, new BigDecimal("10.00"),
                        Instant.parse("2026-10-29T10:00:00Z")),
                new VentaRegistrada("o-2", "p-1", "Teclado", 3, new BigDecimal("30.00"),
                        Instant.parse("2026-10-23T10:00:00Z")),
                new VentaRegistrada("o-3", "p-1", "Teclado", 1, new BigDecimal("5.00")));
        List<ProductoValorado> productos = List.of(
                producto("p-1", "v-1", "Teclado", 4.5, 2, "imagen-teclado", 10, true),
                producto("p-2", "v-1", "Ratón", 4.0, 1, "imagen-raton", 10, true));
        ResumenValoracionesPlataforma valoraciones = new ResumenValoracionesPlataforma(4.33, 3,
                List.of(new DistribucionValoracion(1, 0, 0), new DistribucionValoracion(2, 0, 0),
                        new DistribucionValoracion(3, 1, 33.3), new DistribucionValoracion(4, 1, 33.3),
                        new DistribucionValoracion(5, 1, 33.3)));

        EstadisticasAdministrador estadisticas = EstadisticasAdministrador.calcular(
                ventas, productos, valoraciones, HOY, ZONA);

        assertEquals(3, estadisticas.pedidos());
        assertEquals(7, estadisticas.unidadesVendidas());
        assertEquals(new BigDecimal("65.00"), estadisticas.ingresos());
        assertEquals(4.33, estadisticas.valoracionMedia());
        assertEquals(3, estadisticas.numeroValoraciones());
        assertEquals(7, estadisticas.evolucionVentas().size());
        assertEquals(LocalDate.of(2026, 10, 23), estadisticas.evolucionVentas().get(0).fecha());
        assertEquals(3, estadisticas.evolucionVentas().get(0).unidades());
        assertEquals(1, estadisticas.evolucionVentas().get(0).pedidos());
        assertEquals(3, estadisticas.evolucionVentas().get(6).unidades());
        assertEquals("imagen-teclado", estadisticas.productosMasVendidos().get(0).imagen());
        assertEquals("imagen-teclado", estadisticas.productosMejorValorados().get(0).imagen());
    }

    @Test
    @DisplayName("HU546-CP07: calcula el inventario global y ordena los productos en alerta")
    void calculaInventarioGlobalYProductosEnAlerta() {
        List<ProductoValorado> productos = List.of(
                producto("p-1", "v-1", "Zeta", null, 0, "", 3, true),
                producto("p-2", "v-1", "Alfa", null, 0, "", 5, true),
                producto("p-3", "v-2", "Sin unidades B", null, 0, "", 0, false),
                producto("p-4", "v-2", "Sin unidades A", null, 0, "", 0, true),
                producto("p-5", "v-3", "No disponible", null, 0, "", 8, false));

        EstadisticasAdministrador estadisticas = calcular(List.of(), productos);

        assertEquals(5, estadisticas.productos());
        assertEquals(2, estadisticas.sinStock());
        assertEquals(2, estadisticas.stockBajo());
        assertEquals(2, estadisticas.noDisponibles());
        assertEquals(List.of("p-1", "p-2"),
                estadisticas.productosStockBajo().stream().map(ProductoInventariado::productoId).toList());
        assertEquals(List.of("p-4", "p-3"),
                estadisticas.productosSinStock().stream().map(ProductoInventariado::productoId).toList());
    }

    private static ProductoValorado producto(String productoId, String vendedorId, String nombre,
            Double media, int numeroValoraciones) {
        return producto(productoId, vendedorId, nombre, media, numeroValoraciones, "", 10, true);
    }

    private static ProductoValorado producto(String productoId, String vendedorId, String nombre,
            Double media, int numeroValoraciones, String imagen, int stock, boolean disponible) {
        return new ProductoValorado(productoId, vendedorId, nombre, media, numeroValoraciones, imagen, stock,
                disponible);
    }

    private static EstadisticasAdministrador calcular(List<VentaRegistrada> ventas, List<ProductoValorado> productos) {
        return EstadisticasAdministrador.calcular(ventas, productos, SIN_VALORACIONES, HOY, ZONA);
    }
}
