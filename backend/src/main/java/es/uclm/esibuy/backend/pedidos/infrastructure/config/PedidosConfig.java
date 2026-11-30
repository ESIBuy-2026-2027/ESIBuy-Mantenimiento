package es.uclm.esibuy.backend.pedidos.infrastructure.config;

import java.time.Clock;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.mongodb.core.MongoTemplate;

import es.uclm.esibuy.backend.carrito.application.port.in.GestionCarritoUseCase;
import es.uclm.esibuy.backend.direcciones.application.port.in.GestionDireccionesUseCase;
import es.uclm.esibuy.backend.metodospago.application.port.in.GestionMetodosPagoUseCase;
import es.uclm.esibuy.backend.pedidos.application.port.in.CancelacionPedidoUseCase;
import es.uclm.esibuy.backend.pedidos.application.port.in.ConfirmacionRecepcionPedidoUseCase;
import es.uclm.esibuy.backend.pedidos.application.port.in.ConsultaComprasUseCase;
import es.uclm.esibuy.backend.pedidos.application.port.in.RealizacionPedidoUseCase;
import es.uclm.esibuy.backend.pedidos.application.port.in.SeguimientoEnvioUseCase;
import es.uclm.esibuy.backend.pedidos.application.port.in.ProductosConPedidosUseCase;
import es.uclm.esibuy.backend.pedidos.application.port.in.VentasVendedorUseCase;
import es.uclm.esibuy.backend.pedidos.application.port.in.VentasPlataformaUseCase;
import es.uclm.esibuy.backend.pedidos.application.port.in.VentasParaRankingUseCase;
import es.uclm.esibuy.backend.pedidos.application.port.in.GestionPedidosVendedorUseCase;
import es.uclm.esibuy.backend.pedidos.application.port.out.CarritoPort;
import es.uclm.esibuy.backend.pedidos.application.port.out.ClienteEnSesionPort;
import es.uclm.esibuy.backend.pedidos.application.port.out.ContadorPedidosPort;
import es.uclm.esibuy.backend.pedidos.application.port.out.DireccionesPort;
import es.uclm.esibuy.backend.pedidos.application.port.out.ExistenciasPort;
import es.uclm.esibuy.backend.pedidos.application.port.out.MetodosPagoPort;
import es.uclm.esibuy.backend.pedidos.application.port.out.PagoPort;
import es.uclm.esibuy.backend.pedidos.application.port.out.PedidoRepositoryPort;
import es.uclm.esibuy.backend.pedidos.application.port.out.VendedorEnSesionPort;
import es.uclm.esibuy.backend.pedidos.application.service.CancelacionPedidoService;
import es.uclm.esibuy.backend.pedidos.application.service.ConfirmacionRecepcionPedidoService;
import es.uclm.esibuy.backend.pedidos.application.service.ConsultaComprasService;
import es.uclm.esibuy.backend.pedidos.application.service.DependenciasRealizacionPedido;
import es.uclm.esibuy.backend.pedidos.application.service.RealizacionPedidoService;
import es.uclm.esibuy.backend.pedidos.application.service.SeguimientoEnvioService;
import es.uclm.esibuy.backend.pedidos.application.service.ProductosConPedidosService;
import es.uclm.esibuy.backend.pedidos.application.service.VentasVendedorService;
import es.uclm.esibuy.backend.pedidos.application.service.VentasPlataformaService;
import es.uclm.esibuy.backend.pedidos.application.service.VentasParaRankingService;
import es.uclm.esibuy.backend.pedidos.application.service.GestionPedidosVendedorService;
import es.uclm.esibuy.backend.pedidos.infrastructure.adapter.out.carrito.CarritoAdapter;
import es.uclm.esibuy.backend.pedidos.infrastructure.adapter.out.direcciones.DireccionesAdapter;
import es.uclm.esibuy.backend.pedidos.infrastructure.adapter.out.metodospago.MetodosPagoAdapter;
import es.uclm.esibuy.backend.pedidos.infrastructure.adapter.out.pago.PagoSimuladoAdapter;
import es.uclm.esibuy.backend.pedidos.infrastructure.adapter.out.persistence.ContadorPedidosMongoAdapter;
import es.uclm.esibuy.backend.pedidos.infrastructure.adapter.out.persistence.PedidoDocumentMapper;
import es.uclm.esibuy.backend.pedidos.infrastructure.adapter.out.persistence.PedidoMongoAdapter;
import es.uclm.esibuy.backend.pedidos.infrastructure.adapter.out.persistence.PedidoMongoRepository;
import es.uclm.esibuy.backend.pedidos.infrastructure.adapter.out.productos.ExistenciasAdapter;
import es.uclm.esibuy.backend.pedidos.infrastructure.adapter.out.usuarios.ClienteEnSesionAdapter;
import es.uclm.esibuy.backend.pedidos.infrastructure.adapter.out.usuarios.VendedorEnSesionAdapter;
import es.uclm.esibuy.backend.productos.application.port.in.ExistenciasProductosUseCase;
import es.uclm.esibuy.backend.usuarios.application.port.in.AutenticacionUseCase;

/**
 * Configuración de Spring de los pedidos (HU10): conecta cada puerto con su
 * adaptador, como CarritoConfig. Los
 * nombres de los beans llevan «pedidos» para no chocar con los puertos del
 * mismo nombre de otros módulos.
 */
@Configuration
public class PedidosConfig {

    @Bean
    PedidoRepositoryPort pedidoRepositoryPort(PedidoMongoRepository pedidoMongoRepository) {
        return new PedidoMongoAdapter(pedidoMongoRepository, new PedidoDocumentMapper());
    }

    @Bean
    ContadorPedidosPort contadorPedidosPort(MongoTemplate mongoTemplate) {
        return new ContadorPedidosMongoAdapter(mongoTemplate);
    }

    @Bean
    ClienteEnSesionPort pedidosClienteEnSesionPort(AutenticacionUseCase autenticacionUseCase) {
        return new ClienteEnSesionAdapter(autenticacionUseCase);
    }

    @Bean
    VendedorEnSesionPort pedidosVendedorEnSesionPort(AutenticacionUseCase autenticacionUseCase) {
        return new VendedorEnSesionAdapter(autenticacionUseCase);
    }

    @Bean
    CarritoPort pedidosCarritoPort(GestionCarritoUseCase gestionCarritoUseCase) {
        return new CarritoAdapter(gestionCarritoUseCase);
    }

    @Bean
    MetodosPagoPort pedidosMetodosPagoPort(GestionMetodosPagoUseCase gestionMetodosPagoUseCase) {
        return new MetodosPagoAdapter(gestionMetodosPagoUseCase);
    }

    @Bean
    DireccionesPort pedidosDireccionesPort(GestionDireccionesUseCase gestionDireccionesUseCase) {
        return new DireccionesAdapter(gestionDireccionesUseCase);
    }

    @Bean
    ExistenciasPort pedidosExistenciasPort(ExistenciasProductosUseCase existenciasProductosUseCase) {
        return new ExistenciasAdapter(existenciasProductosUseCase);
    }

    // Pago simulado (HU10): no se mueve dinero
    @Bean
    PagoPort pedidosPagoPort() {
        return new PagoSimuladoAdapter();
    }

    // El reloj es el de UsuariosConfig: con él se fecha el pedido y se elige el año
    // de su número
    @Bean
    RealizacionPedidoUseCase realizacionPedidoUseCase(PedidoRepositoryPort pedidoRepositoryPort,
            ClienteEnSesionPort pedidosClienteEnSesionPort, CarritoPort pedidosCarritoPort,
            MetodosPagoPort pedidosMetodosPagoPort, DireccionesPort pedidosDireccionesPort,
            ExistenciasPort pedidosExistenciasPort, PagoPort pedidosPagoPort, ContadorPedidosPort contadorPedidosPort,
            Clock reloj) {

        DependenciasRealizacionPedido dependencias = new DependenciasRealizacionPedido(
                pedidoRepositoryPort,
                pedidosClienteEnSesionPort,
                pedidosCarritoPort,
                pedidosMetodosPagoPort,
                pedidosDireccionesPort,
                pedidosExistenciasPort,
                pedidosPagoPort,
                contadorPedidosPort,
                reloj);

        return new RealizacionPedidoService(dependencias);
    }

    @Bean
    ConsultaComprasUseCase consultaComprasUseCase(PedidoRepositoryPort pedidoRepositoryPort,
            ClienteEnSesionPort pedidosClienteEnSesionPort) {
        return new ConsultaComprasService(pedidoRepositoryPort, pedidosClienteEnSesionPort);
    }

    @Bean
    ProductosConPedidosUseCase productosConPedidosUseCase(PedidoRepositoryPort pedidoRepositoryPort) {
        return new ProductosConPedidosService(pedidoRepositoryPort);
    }

    // Cancelación (HU12): repone el stock con el mismo puerto de existencias que
    // usa la realización del pedido
    @Bean
    CancelacionPedidoUseCase cancelacionPedidoUseCase(PedidoRepositoryPort pedidoRepositoryPort,
            ClienteEnSesionPort pedidosClienteEnSesionPort, ExistenciasPort pedidosExistenciasPort) {
        return new CancelacionPedidoService(pedidoRepositoryPort, pedidosClienteEnSesionPort, pedidosExistenciasPort);
    }

    @Bean
    ConfirmacionRecepcionPedidoUseCase confirmacionRecepcionPedidoUseCase(
            PedidoRepositoryPort pedidoRepositoryPort,
            ClienteEnSesionPort pedidosClienteEnSesionPort,
            Clock reloj) {
        return new ConfirmacionRecepcionPedidoService(
                pedidoRepositoryPort,
                pedidosClienteEnSesionPort,
                reloj);
    }

    // Ventas del vendedor para sus estadísticas (HU17)
    @Bean
    VentasVendedorUseCase ventasVendedorUseCase(PedidoRepositoryPort pedidoRepositoryPort) {
        return new VentasVendedorService(pedidoRepositoryPort);
    }

    @Bean
    VentasPlataformaUseCase ventasPlataformaUseCase(PedidoRepositoryPort pedidoRepositoryPort) {
        return new VentasPlataformaService(pedidoRepositoryPort);
    }

    @Bean
    VentasParaRankingUseCase ventasParaRankingUseCase(PedidoRepositoryPort pedidoRepositoryPort) {
        return new VentasParaRankingService(pedidoRepositoryPort);
    }

    @Bean
    GestionPedidosVendedorUseCase gestionPedidosVendedorUseCase(PedidoRepositoryPort pedidoRepositoryPort,
            VendedorEnSesionPort pedidosVendedorEnSesionPort, ExistenciasPort pedidosExistenciasPort) {
        return new GestionPedidosVendedorService(pedidoRepositoryPort, pedidosVendedorEnSesionPort,
                pedidosExistenciasPort);
    }

    @Bean
    SeguimientoEnvioUseCase seguimientoEnvioUseCase(
            PedidoRepositoryPort pedidoRepositoryPort,
            ClienteEnSesionPort pedidosClienteEnSesionPort,
            Clock reloj) {

        return new SeguimientoEnvioService(
                pedidoRepositoryPort,
                pedidosClienteEnSesionPort,
                reloj);
    }

}
