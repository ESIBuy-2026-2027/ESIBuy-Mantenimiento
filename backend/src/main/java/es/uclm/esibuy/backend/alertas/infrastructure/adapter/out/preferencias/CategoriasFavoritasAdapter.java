package es.uclm.esibuy.backend.alertas.infrastructure.adapter.out.preferencias;

import java.util.List;

import es.uclm.esibuy.backend.alertas.application.port.out.CategoriasFavoritasPort;
import es.uclm.esibuy.backend.preferencias.application.port.in.CategoriasFavoritasUseCase;

/** Adaptador de salida que pregunta al módulo de preferencias por su puerto de entrada, sin usar su dominio (AB#530). */
public class CategoriasFavoritasAdapter implements CategoriasFavoritasPort {

    private final CategoriasFavoritasUseCase categoriasFavoritas;

    public CategoriasFavoritasAdapter(CategoriasFavoritasUseCase categoriasFavoritas) {
        this.categoriasFavoritas = categoriasFavoritas;
    }

    @Override
    public List<String> clientesConCategoriaFavorita(String categoriaId) {
        return categoriasFavoritas.clientesConCategoriaFavorita(categoriaId);
    }
}
