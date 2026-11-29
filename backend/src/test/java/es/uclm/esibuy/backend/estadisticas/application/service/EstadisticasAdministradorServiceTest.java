package es.uclm.esibuy.backend.estadisticas.application.service;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import es.uclm.esibuy.backend.estadisticas.application.port.out.NombreComercialVendedorPort;
import es.uclm.esibuy.backend.estadisticas.application.port.out.ProductosPlataformaPort;
import es.uclm.esibuy.backend.estadisticas.application.port.out.VentasPlataformaPort;
import es.uclm.esibuy.backend.estadisticas.application.port.out.ValoracionesPlataformaPort;
import es.uclm.esibuy.backend.estadisticas.domain.model.DistribucionValoracion;
import es.uclm.esibuy.backend.estadisticas.domain.model.ProductoValorado;
import es.uclm.esibuy.backend.estadisticas.domain.model.ResumenValoracionesPlataforma;
import es.uclm.esibuy.backend.estadisticas.domain.model.VentaRegistrada;

class EstadisticasAdministradorServiceTest {

    @Test
    @DisplayName("HU521-CP02: resuelve el nombre comercial de los vendedores del ranking")
    void consultaRankingsYEnriqueceLosVendedores() {
        VentasPlataformaPort ventas = () -> List.of(
                new VentaRegistrada("o-1", "p-1", "Teclado", 4, new BigDecimal("40.00"),
                        Instant.parse("2026-10-29T10:00:00Z")));
        ProductosPlataformaPort productos = () -> List.of(
                new ProductoValorado("p-1", "v-1", "Teclado", 4.5, 2, "imagen-teclado", 5, true));
        NombreComercialVendedorPort nombres = vendedorId -> "Tienda " + vendedorId;
        ValoracionesPlataformaPort valoraciones = productoIds -> new ResumenValoracionesPlataforma(4.5, 2,
                List.of(new DistribucionValoracion(1, 0, 0), new DistribucionValoracion(2, 0, 0),
                        new DistribucionValoracion(3, 0, 0), new DistribucionValoracion(4, 1, 50),
                        new DistribucionValoracion(5, 1, 50)));
        Clock clock = Clock.fixed(Instant.parse("2026-10-29T12:00:00Z"), ZoneOffset.UTC);

        var resultado = new EstadisticasAdministradorService(ventas, productos, nombres, valoraciones, clock)
                .consultar(ZoneOffset.UTC);

        assertEquals("p-1", resultado.productosMasVendidos().get(0).productoId());
        assertEquals("imagen-teclado", resultado.productosMasVendidos().get(0).imagen());
        assertEquals("Tienda v-1", resultado.productosMasVendidos().get(0).nombreVendedor());
        assertEquals("p-1", resultado.productosMejorValorados().get(0).productoId());
        assertEquals("imagen-teclado", resultado.productosMejorValorados().get(0).imagen());
        assertEquals("Tienda v-1", resultado.productosMejorValorados().get(0).nombreVendedor());
        assertEquals("Tienda v-1", resultado.vendedoresMejorValorados().get(0).nombreComercial());
        assertEquals(4.5, resultado.vendedoresMejorValorados().get(0).media(), 0.0001);
        assertEquals(1, resultado.pedidos());
        assertEquals(4, resultado.unidadesVendidas());
        assertEquals(new BigDecimal("40.00"), resultado.ingresos());
        assertEquals(4.5, resultado.valoracionMedia());
        assertEquals(2, resultado.numeroValoraciones());
        assertEquals(7, resultado.evolucionVentas().size());
        assertEquals(1, resultado.productos());
        assertEquals(1, resultado.stockBajo());
        assertEquals("p-1", resultado.productosStockBajo().get(0).productoId());
        assertEquals("Tienda v-1", resultado.productosStockBajo().get(0).nombreVendedor());
    }
}
