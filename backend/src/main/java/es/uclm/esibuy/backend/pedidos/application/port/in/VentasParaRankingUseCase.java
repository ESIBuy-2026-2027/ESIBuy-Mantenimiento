package es.uclm.esibuy.backend.pedidos.application.port.in;

import java.util.List;

/** Unidades vendidas por producto para las selecciones públicas del catálogo. */
public interface VentasParaRankingUseCase {

    List<VentaParaRanking> consultar();

    record VentaParaRanking(String productoId, String nombreProducto, int unidades) {
    }
}
