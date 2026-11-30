package es.uclm.esibuy.backend.estadisticas.domain.model;

/** Datos públicos mínimos de un producto disponible para mostrarlo en un ranking. */
public record ProductoPublicoRanking(String productoId, String nombre, String imagen) {

    public ProductoPublicoRanking {
        imagen = imagen == null ? "" : imagen;
    }
}
