package es.uclm.esibuy.backend.alertas.infrastructure.adapter.in.web;

import java.util.List;

import es.uclm.esibuy.backend.alertas.application.port.in.AlertasConsultadas;

/**
 * Respuesta de {@code GET /api/customer/alerts} (AB#529): un mensaje de éxito y una página de las alertas del cliente,
 * de la más reciente a la más antigua, con los datos de paginación de los demás listados ({@code page} empieza en 1 y
 * {@code totalPages} es 0 si no hay alertas) y {@code sinLeer}, las sin leer de todas las páginas. Los errores siguen el
 * formato común {@code {mensaje, code}} de RespuestaError.
 */
public record AlertasResponse(String mensaje, List<AlertaResponse> alertas, int page, int size, long totalItems,
        long totalPages, long sinLeer) {

    static final String CON_ALERTAS = "Alertas consultadas correctamente";
    static final String SIN_ALERTAS = "No tienes alertas";

    // «No tienes alertas» solo si no tiene ninguna, no si ha pedido una página posterior a la última
    public static AlertasResponse de(AlertasConsultadas consultadas) {
        long totalPages = (consultadas.totalElementos() + consultadas.tamano() - 1) / consultadas.tamano();
        return new AlertasResponse(consultadas.totalElementos() == 0 ? SIN_ALERTAS : CON_ALERTAS,
                consultadas.alertas().stream().map(AlertaResponse::de).toList(),
                consultadas.pagina() + 1,
                consultadas.tamano(),
                consultadas.totalElementos(),
                totalPages,
                consultadas.sinLeer());
    }
}
