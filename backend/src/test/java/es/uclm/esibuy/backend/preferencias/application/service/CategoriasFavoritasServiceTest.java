package es.uclm.esibuy.backend.preferencias.application.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.when;

import java.util.List;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import es.uclm.esibuy.backend.preferencias.application.port.out.PreferenciasRepositoryPort;

// Clientes que tienen una categoría como favorita, para avisarles de sus productos nuevos (AB#530). El repositorio es
// un doble de prueba: la consulta en MongoDB se prueba en PreferenciasMongoAdapterTest.
// PENDIENTE DE CONFIRMAR CON EL EQUIPO: caso HU530-CP09, propuesto.
@ExtendWith(MockitoExtension.class)
class CategoriasFavoritasServiceTest {

    @Mock
    private PreferenciasRepositoryPort preferenciasRepository;
    @InjectMocks
    private CategoriasFavoritasService servicio;

    @Test
    @DisplayName("HU530-CP09: devuelve los clientes que tienen la categoría entre sus favoritas")
    void devuelveLosClientesConLaCategoriaFavorita() {
        when(preferenciasRepository.clientesConCategoria("cat-1")).thenReturn(List.of("c-1", "c-2"));

        assertEquals(List.of("c-1", "c-2"), servicio.clientesConCategoriaFavorita("cat-1"));
    }
}
