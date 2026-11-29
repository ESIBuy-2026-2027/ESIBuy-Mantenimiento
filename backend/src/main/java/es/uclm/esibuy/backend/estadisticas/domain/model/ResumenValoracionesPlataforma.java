package es.uclm.esibuy.backend.estadisticas.domain.model;

import java.util.List;

public record ResumenValoracionesPlataforma(Double media, int total, List<DistribucionValoracion> distribucion) {
}
