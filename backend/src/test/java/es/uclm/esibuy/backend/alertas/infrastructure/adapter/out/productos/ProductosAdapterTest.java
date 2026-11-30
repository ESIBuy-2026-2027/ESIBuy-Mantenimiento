package es.uclm.esibuy.backend.alertas.infrastructure.adapter.out.productos;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.util.Optional;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import es.uclm.esibuy.backend.productos.application.port.in.CatalogoProductosUseCase;
import es.uclm.esibuy.backend.productos.application.port.in.ResumenProducto;

// Adaptador de las alertas hacia el módulo de productos (AB#530), sin Spring ni MongoDB.
// PENDIENTE DE CONFIRMAR CON EL EQUIPO: caso HU530-CP19, propuesto.
@ExtendWith(MockitoExtension.class)
class ProductosAdapterTest {

    @Mock
    private CatalogoProductosUseCase catalogo;

    @Test
    @DisplayName("HU530-CP19: el precio actual que paga el cliente se pide al módulo de productos si el producto está disponible")
    void devuelveElPrecioDeUnProductoDisponible() {
        when(catalogo.consultarResumen("p-1", true)).thenReturn(Optional.of(
                new ResumenProducto("p-1", "Teclado", "", new BigDecimal("59.90"), 0, true)));

        assertEquals(Optional.of(new BigDecimal("59.90")),
                new ProductosAdapter(catalogo).precioSiDisponible("p-1", true));
    }

    @Test
    @DisplayName("HU530-CP19: un producto desactivado o eliminado no tiene precio")
    void unProductoNoDisponibleOEliminadoNoTienePrecio() {
        when(catalogo.consultarResumen("p-1", false)).thenReturn(Optional.of(
                new ResumenProducto("p-1", "Teclado", "", new BigDecimal("59.90"), 5, false)));
        when(catalogo.consultarResumen("p-2", false)).thenReturn(Optional.empty());

        ProductosAdapter adapter = new ProductosAdapter(catalogo);
        assertTrue(adapter.precioSiDisponible("p-1", false).isEmpty());
        assertTrue(adapter.precioSiDisponible("p-2", false).isEmpty());
    }
}
