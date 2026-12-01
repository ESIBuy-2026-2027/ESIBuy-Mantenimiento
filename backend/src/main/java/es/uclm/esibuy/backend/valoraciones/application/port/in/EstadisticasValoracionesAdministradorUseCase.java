package es.uclm.esibuy.backend.valoraciones.application.port.in;

import java.util.List;

import es.uclm.esibuy.backend.valoraciones.domain.model.ResumenValoracionesGlobales;

/** Resumen global de las valoraciones de productos, disponible para administradores. */
public interface EstadisticasValoracionesAdministradorUseCase {

    ResumenValoracionesGlobales consultar(List<String> productoIds);
}
