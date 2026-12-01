package es.uclm.esibuy.backend.alertas.infrastructure.adapter.out.categorias;

import java.util.Map;
import java.util.stream.Collectors;

import es.uclm.esibuy.backend.alertas.application.port.out.CategoriasPort;
import es.uclm.esibuy.backend.categorias.application.port.in.ConsultaCategoriasUseCase;
import es.uclm.esibuy.backend.categorias.domain.model.Categoria;
import es.uclm.esibuy.backend.categorias.domain.model.EstadoCategoria;

/**
 * Adaptador de salida que pregunta al módulo de categorías por su puerto de entrada (AB#530). Como el de las
 * preferencias, recibe la categoría que devuelve ese puerto y solo se queda con su id y su nombre.
 */
public class CategoriasAdapter implements CategoriasPort {

    private final ConsultaCategoriasUseCase consultaCategorias;

    public CategoriasAdapter(ConsultaCategoriasUseCase consultaCategorias) {
        this.consultaCategorias = consultaCategorias;
    }

    @Override
    public Map<String, String> nombresDeActivas() {
        return consultaCategorias.listar().stream()
                .filter(categoria -> categoria.estado() == EstadoCategoria.ACTIVA)
                .collect(Collectors.toMap(Categoria::id, Categoria::nombre));
    }
}
