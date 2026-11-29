package es.uclm.esibuy.backend.valoraciones.domain.model;

import java.util.List;

public record ResumenValoracionesGlobales(Double media, int total, List<FrecuenciaPuntuacion> distribucion) {
}
