package es.uclm.esibuy.backend.alertas.application.port.out;

import java.util.List;

/** Lo que las alertas necesitan de las categorías favoritas de los clientes (módulo de preferencias, AB#530). */
public interface CategoriasFavoritasPort {

    /** Ids de los clientes que tienen la categoría entre sus favoritas, sin repetir. */
    List<String> clientesConCategoriaFavorita(String categoriaId);
}
