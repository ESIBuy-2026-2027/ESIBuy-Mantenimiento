package es.uclm.esibuy.backend.estadisticas.application.port.in;

import java.util.List;

/** Consulta pública el ranking de los productos disponibles con más unidades vendidas. */
public interface ProductosMasVendidosUseCase {

    List<ProductoMasVendido> consultar();

    record ProductoMasVendido(String productoId, String nombre, String imagen, int unidades) {
    }
}
