package es.uclm.esibuy.backend.estadisticas.application.service;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.util.List;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import es.uclm.esibuy.backend.estadisticas.application.port.out.ProductosPublicosPort;
import es.uclm.esibuy.backend.estadisticas.application.port.out.VentasPublicasPort;
import es.uclm.esibuy.backend.estadisticas.domain.model.ProductoPublicoRanking;
import es.uclm.esibuy.backend.estadisticas.domain.model.VentaPublicaRegistrada;

class ProductosMasVendidosServiceTest {

    @Test
    @DisplayName("El ranking público ordena las ventas y excluye productos no disponibles")
    void consultaElRankingDeProductosDisponibles() {
        VentasPublicasPort ventas = () -> List.of(
                new VentaPublicaRegistrada("p-1", "Auriculares", 3),
                new VentaPublicaRegistrada("p-2", "Teclado", 5),
                new VentaPublicaRegistrada("p-3", "Monitor", 10));
        ProductosPublicosPort productos = () -> List.of(
                new ProductoPublicoRanking("p-1", "Auriculares", "auriculares.jpg"),
                new ProductoPublicoRanking("p-2", "Teclado", "teclado.jpg"));

        var ranking = new ProductosMasVendidosService(ventas, productos).consultar();

        assertEquals(List.of("p-2", "p-1"), ranking.stream().map(producto -> producto.productoId()).toList());
        assertEquals(List.of(5, 3), ranking.stream().map(producto -> producto.unidades()).toList());
        assertEquals("teclado.jpg", ranking.get(0).imagen());
    }
}
