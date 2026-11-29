package es.uclm.esibuy.backend.estadisticas.application.port.in;

import java.time.ZoneId;

/** Consulta los rankings de ventas y valoraciones de toda la plataforma para el administrador. */
public interface EstadisticasAdministradorUseCase {

    EstadisticasAdministradorResultado consultar(ZoneId zonaHoraria);
}
