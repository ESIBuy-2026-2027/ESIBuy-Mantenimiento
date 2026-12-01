package es.uclm.esibuy.backend.productos.application.port.out;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import es.uclm.esibuy.backend.productos.application.port.in.BuscarCatalogoQuery;
import es.uclm.esibuy.backend.productos.application.port.in.ListarProductosQuery;
import es.uclm.esibuy.backend.productos.domain.model.Producto;
import es.uclm.esibuy.backend.productos.domain.model.ProductoPage;

/**
 * Lo que el módulo de productos necesita de la base de datos (patrón
 * Repository). La aplicación
 * no sabe que detrás está MongoDB: la implementación vive en el adaptador de
 * salida.
 */
public interface ProductoRepositoryPort {

    // Devuelve el producto guardado: si era nuevo, con el id que le ha asignado la
    // base de datos.
    Producto guardar(Producto producto);

    Optional<Producto> buscarPorId(String id);

    // Productos de un vendedor (HU32), del más reciente al más antiguo.
    ProductoPage listarPorVendedor(String vendedorId, ListarProductosQuery query);

    List<Producto> listarTodosPorVendedor(String vendedorId);

    List<Producto> listarTodos();

    // ¿Tiene ya el vendedor un producto con ese nombre? No distingue mayúsculas
    // (HU31).
    boolean existePorVendedorYNombre(String vendedorId, String nombre);

    // Borrado físico del producto (HU35): el documento desaparece de la colección.
    void eliminar(String id);

    ProductoPage buscarEnCatalogo(BuscarCatalogoQuery query);

    /**
     * Precio máximo de los productos que coinciden con los filtros, ignorando el
     * límite superior de precio.
     */
    BigDecimal precioMaximoEnCatalogo(BuscarCatalogoQuery query);

    // Número de productos de cada categoría, por su id (HU39). Las categorías sin
    // productos no aparecen.
    Map<String, Long> contarPorCategoria();

    // Stock al comprar (HU10): resta en una sola operación y solo si hay bastante,
    // devuelve si lo ha restado
    boolean descontarStock(String id, int cantidad);

    // Devuelve el producto como estaba antes de reponer, para avisar a las alertas
    // (AB#529); vacío si no existe
    Optional<Producto> reponerStock(String id, int cantidad);

    // Activa o desactiva el producto (HU16) cambiando solo ese campo, en una sola
    // operación: no pisa el stock que
    // cambie a la vez una compra o una cancelación. Devuelve el producto como
    // estaba antes (AB#529); vacío si no existe
    Optional<Producto> cambiarDisponibilidad(String id, boolean disponible);

    // Modifica el producto (HU34) solo si su stock sigue siendo el esperado, en una
    // sola operación: una compra entre la lectura y el guardado no se pisa.
    // Conserva las valoraciones y la fecha de creación. Devuelve el producto
    // guardado; vacío si el stock ya no era ese (o el producto ya no existe)
    Optional<Producto> modificarSiStockEs(Producto producto, int stockEsperado);

    // Media y número de valoraciones del producto (HU13), ya calculados con todas
    // sus valoraciones
    void actualizarValoracion(String id, double media, int numero);
}
