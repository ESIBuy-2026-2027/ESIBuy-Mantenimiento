package es.uclm.esibuy.backend.estadisticas.infrastructure.adapter.out.pedidos;

import java.util.List;

import es.uclm.esibuy.backend.estadisticas.application.port.out.VentasPublicasPort;
import es.uclm.esibuy.backend.estadisticas.domain.model.VentaPublicaRegistrada;
import es.uclm.esibuy.backend.pedidos.application.port.in.VentasParaRankingUseCase;

/** Adaptador de salida hacia el resumen público de ventas de pedidos. */
public class VentasPublicasAdapter implements VentasPublicasPort {

    private final VentasParaRankingUseCase ventasParaRanking;

    public VentasPublicasAdapter(VentasParaRankingUseCase ventasParaRanking) {
        this.ventasParaRanking = ventasParaRanking;
    }

    @Override
    public List<VentaPublicaRegistrada> consultar() {
        return ventasParaRanking.consultar().stream()
                .map(venta -> new VentaPublicaRegistrada(
                        venta.productoId(), venta.nombreProducto(), venta.unidades()))
                .toList();
    }
}
