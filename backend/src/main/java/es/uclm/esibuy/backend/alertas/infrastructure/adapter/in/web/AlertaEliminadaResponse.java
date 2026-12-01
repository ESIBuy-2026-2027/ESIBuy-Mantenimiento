package es.uclm.esibuy.backend.alertas.infrastructure.adapter.in.web;

/**
 * Respuesta de {@code DELETE /api/customer/alerts/{id}} (AB#532): un mensaje de éxito. Los errores siguen el formato
 * común {@code {mensaje, code}} de RespuestaError.
 */
public record AlertaEliminadaResponse(String mensaje) {

    static final String ELIMINADA = "Alerta eliminada";

    public static AlertaEliminadaResponse exito() {
        return new AlertaEliminadaResponse(ELIMINADA);
    }
}
