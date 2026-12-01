package es.uclm.esibuy.backend.estadisticas.infrastructure.adapter.in.web;

import java.time.DateTimeException;
import java.time.ZoneId;
import java.time.ZoneOffset;

import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import es.uclm.esibuy.backend.estadisticas.application.port.in.EstadisticasAdministradorUseCase;

/** Adaptador de entrada de las estadísticas globales, accesible solo a administradores. */
@RestController
@RequestMapping("/api/admin/statistics")
public class EstadisticasAdministradorController {

    private final EstadisticasAdministradorUseCase estadisticasAdministrador;

    public EstadisticasAdministradorController(EstadisticasAdministradorUseCase estadisticasAdministrador) {
        this.estadisticasAdministrador = estadisticasAdministrador;
    }

    @GetMapping
    public EstadisticasAdministradorResponse consultar(
            @RequestParam(defaultValue = "UTC") String zonaHoraria) {
        return EstadisticasAdministradorResponse.desde(estadisticasAdministrador.consultar(zonaValida(zonaHoraria)));
    }

    private static ZoneId zonaValida(String zonaHoraria) {
        try {
            return ZoneId.of(zonaHoraria);
        } catch (DateTimeException excepcion) {
            return ZoneOffset.UTC;
        }
    }
}
