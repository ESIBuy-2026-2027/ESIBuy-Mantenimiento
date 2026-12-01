package es.uclm.esibuy.backend.productos.application.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.util.List;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import es.uclm.esibuy.backend.productos.application.port.in.ProductoEstadistica;
import es.uclm.esibuy.backend.productos.application.port.out.ProductoRepositoryPort;
import es.uclm.esibuy.backend.productos.domain.model.DatosProducto;
import es.uclm.esibuy.backend.productos.domain.model.Descuento;
import es.uclm.esibuy.backend.productos.domain.model.Producto;

@ExtendWith(MockitoExtension.class)
class ProductosPlataformaServiceTest {

        @Mock
        private ProductoRepositoryPort productoRepository;

        @Test
        @DisplayName("HU520-CP02: devuelve los productos de toda la plataforma con sus medias y cantidades de valoraciones")
        void devuelveResumenDeValoracionesDeTodosLosProductos() {
                when(productoRepository.listarTodos()).thenReturn(List.of(
                                producto("p-1", "Teclado", "v-1", 4.5, 2, "https://example.test/teclado.png", 2, true),
                                producto("p-2", "Ratón", "v-2", null, 0, "", 0, false)));

                List<ProductoEstadistica> productos = new ProductosPlataformaService(productoRepository).listar();

                assertEquals(List.of(
                                new ProductoEstadistica("p-1", "Teclado", "v-1", 4.5, 2,
                                                "https://example.test/teclado.png", 2, true),
                                new ProductoEstadistica("p-2", "Ratón", "v-2", null, 0, "", 0, false)), productos);
        }

        private static Producto producto(String id, String nombre, String vendedorId, Double media,
                        int numeroValoraciones) {
                return producto(id, nombre, vendedorId, media, numeroValoraciones, "", 5, true);
        }

        private static Producto producto(String id, String nombre, String vendedorId, Double media,
                        int numeroValoraciones,
                        String imagen, int stock, boolean disponible) {
                DatosProducto datos = new DatosProducto(
                                new DatosProducto.DatosBasicos(vendedorId, nombre, "", new BigDecimal("10"), stock,
                                                "cat-1", imagen),
                                new DatosProducto.Configuracion(disponible, Descuento.sinDescuento(),
                                                Descuento.sinDescuento()),
                                new DatosProducto.Valoraciones(media, numeroValoraciones));

                return new Producto(id, datos);
        }
}
