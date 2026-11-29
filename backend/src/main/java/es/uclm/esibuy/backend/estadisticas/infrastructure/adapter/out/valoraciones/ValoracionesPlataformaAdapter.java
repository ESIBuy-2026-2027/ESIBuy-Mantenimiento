package es.uclm.esibuy.backend.estadisticas.infrastructure.adapter.out.valoraciones;

import java.util.List;

import es.uclm.esibuy.backend.estadisticas.application.port.out.ValoracionesPlataformaPort;
import es.uclm.esibuy.backend.estadisticas.domain.model.DistribucionValoracion;
import es.uclm.esibuy.backend.estadisticas.domain.model.ResumenValoracionesPlataforma;
import es.uclm.esibuy.backend.valoraciones.application.port.in.EstadisticasValoracionesAdministradorUseCase;

/** Adaptador de salida hacia las estadísticas globales de valoraciones. */
public class ValoracionesPlataformaAdapter implements ValoracionesPlataformaPort {

    private final EstadisticasValoracionesAdministradorUseCase estadisticasValoraciones;

    public ValoracionesPlataformaAdapter(EstadisticasValoracionesAdministradorUseCase estadisticasValoraciones) {
        this.estadisticasValoraciones = estadisticasValoraciones;
    }

    @Override
    public ResumenValoracionesPlataforma consultar(List<String> productoIds) {
        var resumen = estadisticasValoraciones.consultar(productoIds);
        List<DistribucionValoracion> distribucion = resumen.distribucion().stream()
                .map(frecuencia -> new DistribucionValoracion(frecuencia.puntuacion(), frecuencia.numero(),
                        resumen.total() == 0 ? 0 : frecuencia.numero() * 100.0 / resumen.total()))
                .toList();
        return new ResumenValoracionesPlataforma(resumen.media(), resumen.total(), distribucion);
    }
}
