package es.uclm.esibuy.backend.alertas.application.port.in;

import java.util.List;

/**
 * Consulta de sus alertas por parte del cliente (AB#529). Recibe el correo del cliente en sesión: solo ve las suyas.
 * Marcarlas como leídas (AB#531) es de GestionAlertasUseCase.
 */
public interface ConsultaAlertasUseCase {

    /**
     * Las alertas del cliente, de la más reciente a la más antigua. Si no tiene, una lista vacía. Las de producto nuevo
     * (AB#530) llevan el precio actual que paga el cliente y el nombre actual de su categoría.
     */
    List<AlertaConsultada> consultar(String emailCliente);
}
