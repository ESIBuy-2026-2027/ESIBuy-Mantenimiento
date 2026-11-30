package es.uclm.esibuy.backend.alertas.infrastructure.adapter.out.categorias;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import es.uclm.esibuy.backend.categorias.application.port.in.ConsultaCategoriasUseCase;
import es.uclm.esibuy.backend.categorias.domain.model.Categoria;
import es.uclm.esibuy.backend.categorias.domain.model.EstadoCategoria;

// Adaptador de las alertas hacia el módulo de categorías (AB#530), sin Spring ni MongoDB.
// PENDIENTE DE CONFIRMAR CON EL EQUIPO: caso HU530-CP19, propuesto.
@ExtendWith(MockitoExtension.class)
class CategoriasAdapterTest {

    @Mock
    private ConsultaCategoriasUseCase consultaCategorias;

    @Test
    @DisplayName("HU530-CP19: los nombres actuales de las categorías activas se piden al módulo de categorías")
    void devuelveLosNombresDeLasActivas() {
        when(consultaCategorias.listar()).thenReturn(List.of(
                new Categoria("cat-1", "Periféricos", "", EstadoCategoria.ACTIVA),
                new Categoria("cat-2", "Libros", "", EstadoCategoria.INACTIVA)));

        assertEquals(Map.of("cat-1", "Periféricos"), new CategoriasAdapter(consultaCategorias).nombresDeActivas());
    }
}
