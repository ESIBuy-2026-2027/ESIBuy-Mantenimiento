package es.uclm.esibuy.backend.alertas.application.port.out;

import java.util.List;
import java.util.Optional;
import java.util.Set;

import es.uclm.esibuy.backend.alertas.domain.model.Alerta;
import es.uclm.esibuy.backend.alertas.domain.model.AlertaPage;
import es.uclm.esibuy.backend.alertas.domain.model.TipoAlerta;

/** Persistencia de las alertas de los clientes (AB#529), reutilizable por AB#530, AB#531 y AB#532. */
public interface AlertaRepositoryPort {

    /** Guarda varias alertas nuevas a la vez (una por cliente interesado). */
    void guardarTodas(List<Alerta> alertas);

    /**
     * Los clientes que ya tienen una alerta de ese tipo y ese producto, leída o no (AB#530): para no repetirla si el
     * producto se activa otra vez.
     */
    Set<String> clientesConAlerta(String productoId, TipoAlerta tipo);

    /**
     * Los clientes que tienen una alerta de ese tipo y ese producto sin leer (AB#529): para no repetir la de
     * disponibilidad si dos cambios a la vez la generan. Una ya leída no cuenta: si el producto se agota y vuelve otra
     * vez, se avisa de nuevo.
     */
    Set<String> clientesConAlertaSinLeer(String productoId, TipoAlerta tipo);

    /** Una página de las alertas de un cliente, de la más reciente a la más antigua. La página empieza en 0. */
    AlertaPage buscarPorCliente(String clienteId, int pagina, int tamano);

    /** Cuántas alertas sin leer tiene el cliente, en todas las páginas. */
    long contarSinLeer(String clienteId);

    /** Una alerta del cliente (AB#531). Vacío si no existe o es de otro cliente. */
    Optional<Alerta> buscarPorIdYCliente(String alertaId, String clienteId);

    /** Guarda los cambios de una alerta ya existente (AB#531) y la devuelve como queda guardada. */
    Alerta guardar(Alerta alerta);

    /**
     * Marca como leídas, en una sola operación, todas las alertas sin leer del cliente (AB#530) y devuelve cuántas ha
     * cambiado.
     */
    long marcarTodasComoLeidas(String clienteId);

    /**
     * Elimina una alerta del cliente (AB#532), buscándola por id y cliente a la vez. Devuelve si se ha eliminado: falso
     * si no existe o es de otro cliente.
     */
    boolean eliminarPorIdYCliente(String alertaId, String clienteId);
}
