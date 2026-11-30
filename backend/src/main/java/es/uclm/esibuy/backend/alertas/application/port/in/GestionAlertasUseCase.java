package es.uclm.esibuy.backend.alertas.application.port.in;

import es.uclm.esibuy.backend.alertas.domain.model.Alerta;

/**
 * Gestión de sus alertas por parte del cliente: marcarlas como leídas (AB#531) y eliminarlas (AB#532). Recibe el
 * correo del cliente en sesión: solo toca las suyas.
 */
public interface GestionAlertasUseCase {

    /**
     * Marca como leída una alerta del cliente: sigue en su lista, pero deja de ser nueva. Si ya estaba leída, la deja
     * igual. Si no existe o es de otro cliente, lanza AlertaNoEncontradaException.
     */
    Alerta marcarComoLeida(String emailCliente, String alertaId);

    /**
     * Marca como leídas todas las alertas sin leer del cliente (AB#530, desde la campanita o «Mis alertas»). Si no
     * tenía ninguna sin leer no es un error: no cambia nada.
     *
     * @return cuántas alertas se han marcado
     */
    long marcarTodasComoLeidas(String emailCliente);

    /**
     * Elimina una alerta del cliente: desaparece de su lista, leída o no. Si no existe o es de otro cliente, lanza
     * AlertaNoEncontradaException.
     */
    void eliminar(String emailCliente, String alertaId);
}
