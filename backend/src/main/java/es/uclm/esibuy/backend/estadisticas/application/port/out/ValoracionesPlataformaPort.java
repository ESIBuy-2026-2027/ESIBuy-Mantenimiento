package es.uclm.esibuy.backend.estadisticas.application.port.out;

import java.util.List;

import es.uclm.esibuy.backend.estadisticas.domain.model.ResumenValoracionesPlataforma;

/** Consulta los agregados de valoraciones de los productos de la plataforma. */
public interface ValoracionesPlataformaPort {

    ResumenValoracionesPlataforma consultar(List<String> productoIds);
}
