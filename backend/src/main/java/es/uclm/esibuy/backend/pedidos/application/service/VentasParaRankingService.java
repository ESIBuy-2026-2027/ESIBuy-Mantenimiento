package es.uclm.esibuy.backend.pedidos.application.service;

import java.util.List;

import org.springframework.security.access.prepost.PreAuthorize;

import es.uclm.esibuy.backend.pedidos.application.port.in.VentasParaRankingUseCase;
import es.uclm.esibuy.backend.pedidos.application.port.in.VentasParaRankingUseCase.VentaParaRanking;
import es.uclm.esibuy.backend.pedidos.application.port.out.PedidoRepositoryPort;
import es.uclm.esibuy.backend.shared.seguridad.Permisos;

/** Proporciona solo los datos mínimos de ventas que requiere el ranking público del catálogo. */
public class VentasParaRankingService implements VentasParaRankingUseCase {

    private final PedidoRepositoryPort pedidos;

    public VentasParaRankingService(PedidoRepositoryPort pedidos) {
        this.pedidos = pedidos;
    }

    @PreAuthorize(Permisos.PUBLICO)
    @Override
    public List<VentaParaRanking> consultar() {
        return VentasNoCanceladas.consultar(pedidos).stream()
                .map(venta -> new VentaParaRanking(venta.productoId(), venta.nombreProducto(), venta.unidades()))
                .toList();
    }
}
