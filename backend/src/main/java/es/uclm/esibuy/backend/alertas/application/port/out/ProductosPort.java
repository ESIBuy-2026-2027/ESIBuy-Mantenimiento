package es.uclm.esibuy.backend.alertas.application.port.out;

import java.math.BigDecimal;
import java.util.Optional;

/** Lo que las alertas necesitan saber hoy de un producto (módulo de productos, AB#530). */
public interface ProductosPort {

    /**
     * El precio que paga hoy el cliente (con el descuento estándar o premium que le toque), si el producto existe y
     * está disponible; vacío si se ha desactivado o eliminado.
     */
    Optional<BigDecimal> precioSiDisponible(String productoId, boolean clientePremium);
}
