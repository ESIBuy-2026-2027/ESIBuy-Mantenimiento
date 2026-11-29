package es.uclm.esibuy.backend.valoraciones.application.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.util.List;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import es.uclm.esibuy.backend.valoraciones.application.port.out.ValoracionRepositoryPort;
import es.uclm.esibuy.backend.valoraciones.domain.model.FrecuenciaPuntuacion;
import es.uclm.esibuy.backend.valoraciones.domain.model.PuntuacionAgregadaProducto;

@ExtendWith(MockitoExtension.class)
class EstadisticasValoracionesAdministradorServiceTest {

    @Mock
    private ValoracionRepositoryPort valoraciones;

    @Test
    @DisplayName("HU546-CP07: calcula la media y distribución global de valoraciones")
    void resumeValoracionesDeTodosLosProductosIndicados() {
        List<String> productoIds = List.of("p-1", "p-2");
        when(valoraciones.resumirPorProductos(productoIds)).thenReturn(List.of(
                new PuntuacionAgregadaProducto("p-1", 5, 2),
                new PuntuacionAgregadaProducto("p-2", 3, 1)));

        var resumen = new EstadisticasValoracionesAdministradorService(valoraciones).consultar(productoIds);

        assertEquals(3, resumen.total());
        assertEquals(13.0 / 3.0, resumen.media());
        assertEquals(List.of(
                new FrecuenciaPuntuacion(1, 0),
                new FrecuenciaPuntuacion(2, 0),
                new FrecuenciaPuntuacion(3, 1),
                new FrecuenciaPuntuacion(4, 0),
                new FrecuenciaPuntuacion(5, 2)), resumen.distribucion());
        verify(valoraciones).resumirPorProductos(productoIds);
    }

    @Test
    @DisplayName("HU546-CP08: devuelve una distribución vacía si no hay productos")
    void noConsultaValoracionesCuandoNoHayProductos() {
        var resumen = new EstadisticasValoracionesAdministradorService(valoraciones).consultar(List.of());

        assertNull(resumen.media());
        assertEquals(0, resumen.total());
        assertEquals(List.of(
                new FrecuenciaPuntuacion(1, 0),
                new FrecuenciaPuntuacion(2, 0),
                new FrecuenciaPuntuacion(3, 0),
                new FrecuenciaPuntuacion(4, 0),
                new FrecuenciaPuntuacion(5, 0)), resumen.distribucion());
        verifyNoInteractions(valoraciones);
    }
}
