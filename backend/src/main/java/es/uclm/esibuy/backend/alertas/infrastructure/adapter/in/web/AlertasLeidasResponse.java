package es.uclm.esibuy.backend.alertas.infrastructure.adapter.in.web;

/**
 * Respuesta de {@code PATCH /api/customer/alerts/read} (AB#530): un mensaje de éxito y cuántas alertas se han marcado
 * como leídas (0 si no había ninguna sin leer). Los errores siguen el formato común {@code {mensaje, code}} de
 * RespuestaError.
 */
public record AlertasLeidasResponse(String mensaje, long marcadas) {

    static final String MARCADAS_COMO_LEIDAS = "Alertas marcadas como leídas";

    public static AlertasLeidasResponse de(long marcadas) {
        return new AlertasLeidasResponse(MARCADAS_COMO_LEIDAS, marcadas);
    }
}
