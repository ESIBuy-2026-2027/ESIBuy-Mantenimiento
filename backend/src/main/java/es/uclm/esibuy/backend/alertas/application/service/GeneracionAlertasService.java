package es.uclm.esibuy.backend.alertas.application.service;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;

import org.springframework.security.access.prepost.PreAuthorize;

import es.uclm.esibuy.backend.alertas.application.port.in.CambioProducto;
import es.uclm.esibuy.backend.alertas.application.port.in.CambioProducto.Situacion;
import es.uclm.esibuy.backend.alertas.application.port.in.GeneracionAlertasUseCase;
import es.uclm.esibuy.backend.alertas.application.port.in.ProductoNuevo;
import es.uclm.esibuy.backend.alertas.application.port.out.AlertaRepositoryPort;
import es.uclm.esibuy.backend.alertas.application.port.out.CategoriasFavoritasPort;
import es.uclm.esibuy.backend.alertas.application.port.out.FavoritosPort;
import es.uclm.esibuy.backend.alertas.application.port.out.TiposClientePort;
import es.uclm.esibuy.backend.alertas.domain.model.Alerta;
import es.uclm.esibuy.backend.alertas.domain.model.TipoAlerta;
import es.uclm.esibuy.backend.shared.seguridad.Permisos;

/**
 * Genera las alertas de los productos favoritos (AB#529) en el momento en que cambia el producto: una por cada cliente
 * que lo tiene en favoritos. La bajada de precio se mira con el precio que paga cada cliente (estándar o premium).
 * También las de producto nuevo (AB#530) cuando se activa un producto: una por cada cliente con su categoría como
 * favorita.
 */
public class GeneracionAlertasService implements GeneracionAlertasUseCase {

    private final AlertaRepositoryPort alertaRepository;
    private final FavoritosPort favoritos;
    private final TiposClientePort tiposCliente;
    private final CategoriasFavoritasPort categoriasFavoritas;
    private final Clock reloj;

    public GeneracionAlertasService(AlertaRepositoryPort alertaRepository, FavoritosPort favoritos,
            TiposClientePort tiposCliente, CategoriasFavoritasPort categoriasFavoritas, Clock reloj) {
        this.alertaRepository = alertaRepository;
        this.favoritos = favoritos;
        this.tiposCliente = tiposCliente;
        this.categoriasFavoritas = categoriasFavoritas;
        this.reloj = reloj;
    }

    // Solo lo genera el vendedor: al crear su producto activo o al activarlo después
    @PreAuthorize(Permisos.SOLO_VENDEDOR)
    @Override
    public void notificarProductoNuevo(ProductoNuevo producto) {
        List<String> clientes = categoriasFavoritas.clientesConCategoriaFavorita(producto.categoriaId());
        if (clientes.isEmpty()) {
            return;
        }
        // Si el producto se activa otra vez, quien ya tiene su alerta de producto nuevo no recibe otra
        Set<String> yaAvisados = alertaRepository.clientesConAlerta(producto.productoId(), TipoAlerta.PRODUCTO_NUEVO);
        // Decisión del equipo: quien ya lo tiene en favoritos lo conoce, así que no es «nuevo» para él; si se puede
        // comprar, ya le llega la alerta de disponibilidad (AB#529)
        Set<String> conFavorito = Set.copyOf(favoritos.clientesConFavorito(producto.productoId()));
        Instant ahora = Instant.now(reloj);
        List<Alerta> alertas = clientes.stream()
                .distinct()
                .filter(clienteId -> !clienteId.equals(producto.vendedorId()) && !yaAvisados.contains(clienteId)
                        && !conFavorito.contains(clienteId))
                .map(clienteId -> Alerta.productoNuevo(clienteId, producto.productoId(), producto.nombreProducto(),
                        producto.imagenProducto(), producto.categoriaId(), ahora))
                .toList();
        if (!alertas.isEmpty()) {
            alertaRepository.guardarTodas(alertas);
        }
    }

    // Lo genera el vendedor al modificar o activar su producto, o el cliente al cancelar un pedido (repone stock)
    @PreAuthorize(Permisos.CLIENTE_O_VENDEDOR)
    @Override
    public void notificarCambio(CambioProducto cambio) {
        Situacion antes = cambio.antes();
        Situacion despues = cambio.despues();
        // Decisión del equipo: una bajada solo se avisa si el producto se puede comprar después del cambio (activo y con
        // stock); de uno inactivo o agotado no interesa el precio. Si a la vez vuelve a estar disponible, llegan las dos
        boolean bajaEstandar = despues.comprable()
                && Alerta.esBajadaDePrecio(antes.precioEstandar(), despues.precioEstandar());
        boolean bajaPremium = despues.comprable()
                && Alerta.esBajadaDePrecio(antes.precioPremium(), despues.precioPremium());
        boolean vuelve = Alerta.vuelveAEstarDisponible(antes.comprable(), despues.comprable());
        if (!bajaEstandar && !bajaPremium && !vuelve) {
            return;
        }
        List<String> clientes = favoritos.clientesConFavorito(cambio.productoId());
        if (clientes.isEmpty()) {
            return;
        }
        // Solo hace falta saber quién es premium si ha bajado algún precio
        Set<String> premium = bajaEstandar || bajaPremium ? tiposCliente.premiumEntre(clientes) : Set.of();
        // Quien aún no ha leído su alerta de disponibilidad de este producto no recibe otra: así dos cambios a la vez
        // (p. ej. el vendedor repone stock mientras se cancela un pedido) no la repiten
        Set<String> yaAvisados = vuelve
                ? alertaRepository.clientesConAlertaSinLeer(cambio.productoId(), TipoAlerta.DISPONIBILIDAD)
                : Set.of();
        Instant ahora = Instant.now(reloj);
        List<Alerta> alertas = new ArrayList<>();
        for (String clienteId : clientes) {
            boolean avisarDisponibilidad = vuelve && !yaAvisados.contains(clienteId);
            alertas.addAll(alertasDelCliente(clienteId, premium.contains(clienteId), avisarDisponibilidad, cambio,
                    ahora));
        }
        if (!alertas.isEmpty()) {
            alertaRepository.guardarTodas(alertas);
        }
    }

    private static List<Alerta> alertasDelCliente(String clienteId, boolean esPremium, boolean vuelve,
            CambioProducto cambio, Instant ahora) {
        List<Alerta> alertas = new ArrayList<>();
        if (vuelve) {
            alertas.add(Alerta.disponibilidad(clienteId, cambio.productoId(), cambio.nombreProducto(),
                    cambio.imagenProducto(), ahora));
        }
        BigDecimal anterior = esPremium ? cambio.antes().precioPremium() : cambio.antes().precioEstandar();
        BigDecimal nuevo = esPremium ? cambio.despues().precioPremium() : cambio.despues().precioEstandar();
        if (cambio.despues().comprable() && Alerta.esBajadaDePrecio(anterior, nuevo)) {
            alertas.add(Alerta.bajadaDePrecio(clienteId, cambio.productoId(), cambio.nombreProducto(),
                    cambio.imagenProducto(), anterior, nuevo, ahora));
        }
        return alertas;
    }
}
