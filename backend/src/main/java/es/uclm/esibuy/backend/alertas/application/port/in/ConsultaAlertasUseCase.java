package es.uclm.esibuy.backend.alertas.application.port.in;

/**
 * Consulta de sus alertas por parte del cliente (AB#529). Recibe el correo del cliente en sesión: solo ve las suyas.
 * Marcarlas como leídas (AB#531) es de GestionAlertasUseCase.
 */
public interface ConsultaAlertasUseCase {

    /**
     * Una página de las alertas del cliente, de la más reciente a la más antigua, con el total de alertas y de alertas
     * sin leer. Si no tiene, una página vacía. Las de producto nuevo (AB#530) llevan el precio actual que paga el
     * cliente y el nombre actual de su categoría.
     *
     * @param pagina número de página, desde 0
     * @param tamano alertas por página, de 1 a 50
     * @throws es.uclm.esibuy.backend.alertas.domain.exception.AlertaInvalidaException si la página o el tamaño no son
     *         válidos
     */
    AlertasConsultadas consultar(String emailCliente, int pagina, int tamano);
}
