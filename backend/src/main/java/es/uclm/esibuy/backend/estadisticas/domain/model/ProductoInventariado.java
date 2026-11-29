package es.uclm.esibuy.backend.estadisticas.domain.model;

/** Inventario actual de un producto; {@code valoracionMedia} es null si aún no tiene valoraciones. */
public record ProductoInventariado(String productoId, String nombre, String imagen, int stock, boolean disponible,
        Double valoracionMedia, int numeroValoraciones) {
}
