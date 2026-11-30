package es.uclm.esibuy.backend.preferencias.application.port.in;

import java.util.List;

/**
 * Consulta inversa de las categorías favoritas (AB#530): qué clientes tienen una categoría entre sus favoritas, para
 * avisarles de los productos nuevos. La usa el módulo de alertas cuando un vendedor activa un producto.
 */
public interface CategoriasFavoritasUseCase {

    /** Ids de los clientes que tienen la categoría entre sus favoritas, sin repetir; vacío si no la tiene nadie. */
    List<String> clientesConCategoriaFavorita(String categoriaId);
}
