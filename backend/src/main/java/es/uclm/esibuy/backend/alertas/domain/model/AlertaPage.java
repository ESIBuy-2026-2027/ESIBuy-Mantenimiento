package es.uclm.esibuy.backend.alertas.domain.model;

import java.util.List;

/**
 * Una página de las alertas de un cliente, de la más reciente a la más antigua. La página empieza en 0;
 * {@code totalElementos} cuenta todas las alertas del cliente, no solo las de esta página.
 */
public record AlertaPage(List<Alerta> alertas, int pagina, int tamano, long totalElementos) {
}
