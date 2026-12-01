package es.uclm.esibuy.backend.alertas.application.port.in;

import java.util.List;

/**
 * Una página de las alertas que consulta el cliente, de la más reciente a la más antigua.
 *
 * @param alertas las alertas de esta página
 * @param pagina número de la página, desde 0
 * @param tamano alertas por página
 * @param totalElementos todas las alertas del cliente
 * @param sinLeer todas las alertas sin leer del cliente, estén o no en esta página (para el contador de la campanita)
 */
public record AlertasConsultadas(List<AlertaConsultada> alertas, int pagina, int tamano, long totalElementos,
        long sinLeer) {
}
