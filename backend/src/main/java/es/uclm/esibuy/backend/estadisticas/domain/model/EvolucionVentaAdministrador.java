package es.uclm.esibuy.backend.estadisticas.domain.model;

import java.math.BigDecimal;
import java.time.LocalDate;

public record EvolucionVentaAdministrador(LocalDate fecha, int pedidos, int unidades, BigDecimal ingresos) {
}
