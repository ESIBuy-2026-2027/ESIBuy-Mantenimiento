package es.uclm.esibuy.backend.alertas.application.service;

import static org.junit.jupiter.api.Assertions.assertAll;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.anyBoolean;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import es.uclm.esibuy.backend.alertas.application.port.in.AlertaConsultada;
import es.uclm.esibuy.backend.alertas.application.port.in.AlertasConsultadas;
import es.uclm.esibuy.backend.alertas.application.port.out.AlertaRepositoryPort;
import es.uclm.esibuy.backend.alertas.application.port.out.CategoriasPort;
import es.uclm.esibuy.backend.alertas.application.port.out.ClienteEnSesionPort;
import es.uclm.esibuy.backend.alertas.application.port.out.ProductosPort;
import es.uclm.esibuy.backend.alertas.application.port.out.TiposClientePort;
import es.uclm.esibuy.backend.alertas.domain.exception.AlertaInvalidaException;
import es.uclm.esibuy.backend.alertas.domain.model.Alerta;
import es.uclm.esibuy.backend.alertas.domain.model.AlertaPage;

// Consulta de sus alertas por parte del cliente en sesión (AB#529). Los puertos de salida son dobles de prueba.
// Desde AB#530, las de producto nuevo llevan el precio actual que paga el cliente y el nombre actual de su categoría.
// PENDIENTE DE CONFIRMAR CON EL EQUIPO: casos HU529-CP09 y HU530-CP18, propuestos.
@ExtendWith(MockitoExtension.class)
class ConsultaAlertasServiceTest {

    private static final String CLIENTE = "cliente@esibuy.test";
    private static final Instant HOY = Instant.parse("2026-11-26T10:00:00Z");
    private static final Instant AYER = Instant.parse("2026-11-25T10:00:00Z");

    @Mock
    private AlertaRepositoryPort alertaRepository;
    @Mock
    private ClienteEnSesionPort clienteEnSesion;
    @Mock
    private TiposClientePort tiposCliente;
    @Mock
    private ProductosPort productos;
    @Mock
    private CategoriasPort categorias;
    @InjectMocks
    private ConsultaAlertasService servicio;

    @Test
    @DisplayName("HU529-CP09: el cliente consulta las alertas de su cuenta, en el orden del repositorio (de la más reciente a la más antigua)")
    void elClienteConsultaSusAlertas() {
        List<Alerta> suyas = List.of(
                Alerta.disponibilidad("c-1", "p-2", "Ratón", "https://img.test/p.png", HOY),
                Alerta.disponibilidad("c-1", "p-1", "Teclado", "https://img.test/p.png", AYER));
        when(clienteEnSesion.idPorCorreo(CLIENTE)).thenReturn("c-1");
        when(alertaRepository.buscarPorCliente("c-1", 0, 10)).thenReturn(pagina(suyas));

        assertEquals(suyas, servicio.consultar(CLIENTE, 0, 10).alertas().stream().map(AlertaConsultada::alerta).toList());
    }

    @Test
    @DisplayName("HU529-CP09: un cliente sin alertas recibe una lista vacía")
    void unClienteSinAlertasRecibeUnaListaVacia() {
        when(clienteEnSesion.idPorCorreo(CLIENTE)).thenReturn("c-1");
        when(alertaRepository.buscarPorCliente("c-1", 0, 10)).thenReturn(pagina(List.of()));

        assertTrue(servicio.consultar(CLIENTE, 0, 10).alertas().isEmpty());
    }

    @Test
    @DisplayName("HU530-CP18: una alerta de producto nuevo se consulta con el precio que paga hoy el cliente y el nombre actual de su categoría")
    void unProductoNuevoLlevaSuPrecioYSuCategoriaActuales() {
        when(clienteEnSesion.idPorCorreo(CLIENTE)).thenReturn("c-1");
        when(alertaRepository.buscarPorCliente("c-1", 0, 10)).thenReturn(pagina(List.of(
                Alerta.productoNuevo("c-1", "p-1", "Teclado", "", "cat-1", HOY),
                Alerta.disponibilidad("c-1", "p-2", "Ratón", "", AYER))));
        when(tiposCliente.premiumEntre(List.of("c-1"))).thenReturn(Set.of("c-1"));
        when(productos.precioSiDisponible("p-1", true)).thenReturn(Optional.of(new BigDecimal("59.90")));
        when(categorias.nombresDeActivas()).thenReturn(Map.of("cat-1", "Periféricos"));

        List<AlertaConsultada> consultadas = servicio.consultar(CLIENTE, 0, 10).alertas();

        AlertaConsultada nuevo = consultadas.get(0);
        AlertaConsultada otra = consultadas.get(1);
        assertAll(
                () -> assertEquals(new BigDecimal("59.90"), nuevo.precioActual()),
                () -> assertEquals("Periféricos", nuevo.categoriaNombre()),
                () -> assertNull(otra.precioActual()),
                () -> assertNull(otra.categoriaNombre()));
        // Solo se pregunta por el producto de la alerta de producto nuevo
        verify(productos).precioSiDisponible(eq("p-1"), anyBoolean());
    }

    @Test
    @DisplayName("HU530-CP18: si el producto ya no está disponible o la categoría ya no está activa, la alerta va sin precio o sin categoría")
    void sinProductoDisponibleNiCategoriaActivaVaSinEsosDatos() {
        when(clienteEnSesion.idPorCorreo(CLIENTE)).thenReturn("c-1");
        when(alertaRepository.buscarPorCliente("c-1", 0, 10))
                .thenReturn(pagina(List.of(Alerta.productoNuevo("c-1", "p-1", "Teclado", "", "cat-1", HOY))));
        when(tiposCliente.premiumEntre(List.of("c-1"))).thenReturn(Set.of());
        when(productos.precioSiDisponible("p-1", false)).thenReturn(Optional.empty());
        when(categorias.nombresDeActivas()).thenReturn(Map.of("cat-2", "Libros"));

        AlertaConsultada consultada = servicio.consultar(CLIENTE, 0, 10).alertas().get(0);

        assertNull(consultada.precioActual());
        assertNull(consultada.categoriaNombre());
    }

    @Test
    @DisplayName("HU530-CP18: sin alertas de producto nuevo no se consulta ni el tipo de cliente, ni productos, ni categorías")
    void sinProductosNuevosNoSeConsultaNadaMas() {
        when(clienteEnSesion.idPorCorreo(CLIENTE)).thenReturn("c-1");
        when(alertaRepository.buscarPorCliente("c-1", 0, 10))
                .thenReturn(pagina(List.of(Alerta.disponibilidad("c-1", "p-2", "Ratón", "", AYER))));

        servicio.consultar(CLIENTE, 0, 10);

        verifyNoInteractions(tiposCliente, productos, categorias);
    }

    // Paginación de las alertas, por si un cliente acumula muchas (sin HU: mejora técnica)
    @Test
    @DisplayName("paginación de alertas: devuelve la página pedida con el total de alertas y las sin leer de todas las páginas")
    void devuelveLaPaginaConLosTotales() {
        List<Alerta> segunda = List.of(Alerta.disponibilidad("c-1", "p-3", "Monitor", "", AYER));
        when(clienteEnSesion.idPorCorreo(CLIENTE)).thenReturn("c-1");
        when(alertaRepository.buscarPorCliente("c-1", 1, 2)).thenReturn(new AlertaPage(segunda, 1, 2, 3));
        when(alertaRepository.contarSinLeer("c-1")).thenReturn(2L);

        AlertasConsultadas consultadas = servicio.consultar(CLIENTE, 1, 2);

        assertAll(
                () -> assertEquals(segunda, consultadas.alertas().stream().map(AlertaConsultada::alerta).toList()),
                () -> assertEquals(1, consultadas.pagina()),
                () -> assertEquals(2, consultadas.tamano()),
                () -> assertEquals(3, consultadas.totalElementos()),
                () -> assertEquals(2, consultadas.sinLeer()));
    }

    @ParameterizedTest(name = "página {0}, tamaño {1}")
    @CsvSource({ "-1, 10", "0, 0", "0, 51" })
    @DisplayName("paginación de alertas: una página negativa o un tamaño fuera de 1 a 50 se rechaza sin consultar nada")
    void unaPaginaInvalidaSeRechaza(int pagina, int tamano) {
        assertThrows(AlertaInvalidaException.class, () -> servicio.consultar(CLIENTE, pagina, tamano));

        verifyNoInteractions(clienteEnSesion, alertaRepository);
    }

    private static AlertaPage pagina(List<Alerta> alertas) {
        return new AlertaPage(alertas, 0, 10, alertas.size());
    }
}
