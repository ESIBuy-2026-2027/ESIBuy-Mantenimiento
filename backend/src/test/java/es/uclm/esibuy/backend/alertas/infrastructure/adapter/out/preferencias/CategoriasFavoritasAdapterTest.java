package es.uclm.esibuy.backend.alertas.infrastructure.adapter.out.preferencias;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.when;

import java.util.List;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import es.uclm.esibuy.backend.preferencias.application.port.in.CategoriasFavoritasUseCase;

// Adaptador de las alertas hacia el módulo de preferencias (AB#530), sin Spring ni MongoDB.
// PENDIENTE DE CONFIRMAR CON EL EQUIPO: caso HU530-CP11, propuesto.
@ExtendWith(MockitoExtension.class)
class CategoriasFavoritasAdapterTest {

    @Mock
    private CategoriasFavoritasUseCase categoriasFavoritas;

    @Test
    @DisplayName("HU530-CP11: quién tiene la categoría como favorita se pide al módulo de preferencias por su puerto de entrada")
    void preguntaAlModuloDePreferencias() {
        when(categoriasFavoritas.clientesConCategoriaFavorita("cat-1")).thenReturn(List.of("c-1"));

        assertEquals(List.of("c-1"),
                new CategoriasFavoritasAdapter(categoriasFavoritas).clientesConCategoriaFavorita("cat-1"));
    }
}
