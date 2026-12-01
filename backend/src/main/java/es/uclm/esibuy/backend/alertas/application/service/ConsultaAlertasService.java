package es.uclm.esibuy.backend.alertas.application.service;

import java.util.List;
import java.util.Map;

import org.springframework.security.access.prepost.PreAuthorize;

import es.uclm.esibuy.backend.alertas.application.port.in.AlertaConsultada;
import es.uclm.esibuy.backend.alertas.application.port.in.AlertasConsultadas;
import es.uclm.esibuy.backend.alertas.application.port.in.ConsultaAlertasUseCase;
import es.uclm.esibuy.backend.alertas.application.port.out.AlertaRepositoryPort;
import es.uclm.esibuy.backend.alertas.application.port.out.CategoriasPort;
import es.uclm.esibuy.backend.alertas.application.port.out.ClienteEnSesionPort;
import es.uclm.esibuy.backend.alertas.application.port.out.ProductosPort;
import es.uclm.esibuy.backend.alertas.application.port.out.TiposClientePort;
import es.uclm.esibuy.backend.alertas.domain.exception.AlertaInvalidaException;
import es.uclm.esibuy.backend.alertas.domain.model.Alerta;
import es.uclm.esibuy.backend.alertas.domain.model.AlertaPage;
import es.uclm.esibuy.backend.shared.seguridad.Permisos;

/**
 * Consulta de sus alertas por parte del cliente en sesión (AB#529). Las de producto nuevo (AB#530) se completan al
 * consultar con el precio que paga hoy el cliente y el nombre actual de su categoría, para que no queden desfasados.
 */
public class ConsultaAlertasService implements ConsultaAlertasUseCase {

    private static final int TAMANO_MAXIMO = 50;

    private final AlertaRepositoryPort alertaRepository;
    private final ClienteEnSesionPort clienteEnSesion;
    private final TiposClientePort tiposCliente;
    private final ProductosPort productos;
    private final CategoriasPort categorias;

    public ConsultaAlertasService(AlertaRepositoryPort alertaRepository, ClienteEnSesionPort clienteEnSesion,
            TiposClientePort tiposCliente, ProductosPort productos, CategoriasPort categorias) {
        this.alertaRepository = alertaRepository;
        this.clienteEnSesion = clienteEnSesion;
        this.tiposCliente = tiposCliente;
        this.productos = productos;
        this.categorias = categorias;
    }

    // Paginada por si un cliente acumula muchas alertas; solo se completan las de la página pedida. El contador de sin
    // leer es de todas, para la campanita
    @PreAuthorize(Permisos.SOLO_CLIENTE_PROPIO)
    @Override
    public AlertasConsultadas consultar(String emailCliente, int pagina, int tamano) {
        if (pagina < 0 || tamano < 1 || tamano > TAMANO_MAXIMO) {
            throw new AlertaInvalidaException("La página o el tamaño pedidos no son válidos");
        }
        String clienteId = clienteEnSesion.idPorCorreo(emailCliente);
        AlertaPage encontradas = alertaRepository.buscarPorCliente(clienteId, pagina, tamano);
        return new AlertasConsultadas(completar(clienteId, encontradas.alertas()), pagina, tamano,
                encontradas.totalElementos(), alertaRepository.contarSinLeer(clienteId));
    }

    private List<AlertaConsultada> completar(String clienteId, List<Alerta> alertas) {
        // Sin productos nuevos no hace falta preguntar nada más
        if (alertas.stream().noneMatch(Alerta::esDeProductoNuevo)) {
            return alertas.stream().map(AlertaConsultada::sinDatosActuales).toList();
        }
        boolean premium = tiposCliente.premiumEntre(List.of(clienteId)).contains(clienteId);
        Map<String, String> nombres = categorias.nombresDeActivas();
        return alertas.stream()
                .map(alerta -> alerta.esDeProductoNuevo() ? conDatosActuales(alerta, premium, nombres)
                        : AlertaConsultada.sinDatosActuales(alerta))
                .toList();
    }

    private AlertaConsultada conDatosActuales(Alerta alerta, boolean premium, Map<String, String> nombres) {
        String categoriaId = alerta.getDetalle().categoriaId();
        return new AlertaConsultada(alerta,
                productos.precioSiDisponible(alerta.getProductoId(), premium).orElse(null),
                categoriaId == null ? null : nombres.get(categoriaId));
    }
}
