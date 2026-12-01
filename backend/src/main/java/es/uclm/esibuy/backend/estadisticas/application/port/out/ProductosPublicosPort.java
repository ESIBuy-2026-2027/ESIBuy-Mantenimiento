package es.uclm.esibuy.backend.estadisticas.application.port.out;

import java.util.List;

import es.uclm.esibuy.backend.estadisticas.domain.model.ProductoPublicoRanking;

/** Productos disponibles que necesita el ranking público. */
public interface ProductosPublicosPort {

    List<ProductoPublicoRanking> consultar();
}
