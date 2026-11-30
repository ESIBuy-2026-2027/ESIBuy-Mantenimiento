package es.uclm.esibuy.backend.alertas.application.port.in;

import java.math.BigDecimal;

import es.uclm.esibuy.backend.alertas.domain.model.Alerta;

/**
 * Una alerta tal como la consulta el cliente (AB#529). Las de producto nuevo (AB#530) llevan además lo que se lee al
 * consultar, para que esté al día: el precio que paga hoy el cliente y el nombre de la categoría por la que se avisó.
 *
 * @param alerta la alerta guardada
 * @param precioActual precio actual que paga el cliente (estándar o premium); nulo si no es de producto nuevo o si el
 *        producto ya no está disponible
 * @param categoriaNombre nombre actual de la categoría; nulo si no es de producto nuevo o si la categoría ya no está
 *        activa
 */
public record AlertaConsultada(Alerta alerta, BigDecimal precioActual, String categoriaNombre) {

    /** Una alerta que no lleva datos actuales: las de bajada de precio y disponibilidad. */
    public static AlertaConsultada sinDatosActuales(Alerta alerta) {
        return new AlertaConsultada(alerta, null, null);
    }
}
