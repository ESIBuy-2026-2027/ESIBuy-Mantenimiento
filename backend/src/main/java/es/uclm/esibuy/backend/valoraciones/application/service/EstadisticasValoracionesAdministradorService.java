package es.uclm.esibuy.backend.valoraciones.application.service;

import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import java.util.Set;

import org.springframework.security.access.prepost.PreAuthorize;

import es.uclm.esibuy.backend.shared.seguridad.Permisos;
import es.uclm.esibuy.backend.valoraciones.application.port.in.EstadisticasValoracionesAdministradorUseCase;
import es.uclm.esibuy.backend.valoraciones.application.port.out.ValoracionRepositoryPort;
import es.uclm.esibuy.backend.valoraciones.domain.model.FrecuenciaPuntuacion;
import es.uclm.esibuy.backend.valoraciones.domain.model.PuntuacionAgregadaProducto;
import es.uclm.esibuy.backend.valoraciones.domain.model.ResumenValoracionesGlobales;

public class EstadisticasValoracionesAdministradorService implements EstadisticasValoracionesAdministradorUseCase {

    private final ValoracionRepositoryPort valoraciones;

    public EstadisticasValoracionesAdministradorService(ValoracionRepositoryPort valoraciones) {
        this.valoraciones = valoraciones;
    }

    @PreAuthorize(Permisos.SOLO_ADMINISTRADOR)
    @Override
    public ResumenValoracionesGlobales consultar(List<String> productoIds) {
        Objects.requireNonNull(productoIds, "La lista de productos no puede ser nula");
        if (productoIds.isEmpty()) {
            return resumenVacio();
        }

        Set<String> idsPermitidos = Set.copyOf(productoIds);
        int[] frecuencias = new int[6];
        int total = 0;
        long suma = 0;
        for (PuntuacionAgregadaProducto agregada : valoraciones.resumirPorProductos(productoIds)) {
            if (!idsPermitidos.contains(agregada.productoId())
                    || agregada.puntuacion() < 1 || agregada.puntuacion() > 5 || agregada.numero() <= 0) {
                throw new IllegalStateException("El repositorio devolvió una puntuación agregada inválida");
            }
            frecuencias[agregada.puntuacion()] = Math.addExact(frecuencias[agregada.puntuacion()], agregada.numero());
            total = Math.addExact(total, agregada.numero());
            suma = Math.addExact(suma, (long) agregada.puntuacion() * agregada.numero());
        }
        return new ResumenValoracionesGlobales(total == 0 ? null : (double) suma / total, total,
                distribucion(frecuencias));
    }

    private static ResumenValoracionesGlobales resumenVacio() {
        return new ResumenValoracionesGlobales(null, 0, distribucion(new int[6]));
    }

    private static List<FrecuenciaPuntuacion> distribucion(int[] frecuencias) {
        List<FrecuenciaPuntuacion> resultado = new ArrayList<>();
        for (int estrellas = 1; estrellas <= 5; estrellas++) {
            resultado.add(new FrecuenciaPuntuacion(estrellas, frecuencias[estrellas]));
        }
        return List.copyOf(resultado);
    }
}
