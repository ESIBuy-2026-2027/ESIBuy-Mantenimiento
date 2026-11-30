package es.uclm.esibuy.backend.estadisticas.application.port.out;

import java.util.List;

import es.uclm.esibuy.backend.estadisticas.domain.model.VentaPublicaRegistrada;

/** Unidades de las ventas no canceladas que necesita el ranking público. */
public interface VentasPublicasPort {

    List<VentaPublicaRegistrada> consultar();
}
