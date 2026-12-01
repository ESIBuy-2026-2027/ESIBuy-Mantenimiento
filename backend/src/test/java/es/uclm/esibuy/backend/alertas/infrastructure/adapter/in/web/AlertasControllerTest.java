package es.uclm.esibuy.backend.alertas.infrastructure.adapter.in.web;

import static org.hamcrest.Matchers.nullValue;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import es.uclm.esibuy.backend.alertas.application.port.in.AlertaConsultada;
import es.uclm.esibuy.backend.alertas.application.port.in.AlertasConsultadas;
import es.uclm.esibuy.backend.alertas.application.port.in.ConsultaAlertasUseCase;
import es.uclm.esibuy.backend.alertas.application.port.in.GestionAlertasUseCase;
import es.uclm.esibuy.backend.alertas.domain.exception.AlertaInvalidaException;
import es.uclm.esibuy.backend.alertas.domain.exception.AlertaNoEncontradaException;
import es.uclm.esibuy.backend.alertas.domain.model.Alerta;
import es.uclm.esibuy.backend.alertas.domain.model.DetalleAlerta;
import es.uclm.esibuy.backend.alertas.domain.model.TipoAlerta;
import es.uclm.esibuy.backend.shared.config.SecurityConfig;

// Alertas del cliente: GET /api/customer/alerts (AB#529), PATCH /api/customer/alerts/{id}/read (AB#531) y
// DELETE /api/customer/alerts/{id} (AB#532). Los casos de uso son dobles de prueba; la seguridad es la real (SecurityConfig: /api/customer/** solo para CLIENTE) y
// los errores los traduce ManejadorGlobalErrores.
// PENDIENTE DE CONFIRMAR CON EL EQUIPO: casos HU529-CP17 y CP18, propuestos.
@WebMvcTest(AlertasController.class)
@Import(SecurityConfig.class)
class AlertasControllerTest {

    private static final String URL = "/api/customer/alerts";
    private static final String URL_LEIDA = URL + "/a-1/read";
    private static final String URL_ALERTA = URL + "/a-1";
    private static final String URL_TODAS_LEIDAS = URL + "/read";
    private static final String CLIENTE = "cliente@esibuy.test";
    private static final Instant HOY = Instant.parse("2026-11-26T10:00:00Z");

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private ConsultaAlertasUseCase consultaAlertas;

    @MockitoBean
    private GestionAlertasUseCase gestionAlertas;

    @Test
    @DisplayName("HU529-CP17: el cliente en sesión recibe 200 con un mensaje de éxito y sus alertas, con el producto de cada una")
    void elClienteRecibeSusAlertas() throws Exception {
        when(consultaAlertas.consultar(CLIENTE, 0, 10)).thenReturn(pagina(
                new AlertaConsultada(new Alerta("a-2", "c-1", "p-2", TipoAlerta.BAJADA_PRECIO, HOY, false,
                        new DetalleAlerta("Ratón", "https://img.test/p.png", new BigDecimal("20.00"), new BigDecimal("15.50"))),
                        null, null),
                new AlertaConsultada(new Alerta("a-1", "c-1", "p-1", TipoAlerta.DISPONIBILIDAD, HOY, true,
                        new DetalleAlerta("Teclado", "https://img.test/p.png", null, null)), null, null)));

        mockMvc.perform(get(URL).with(user(CLIENTE).roles("CLIENTE")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.mensaje").value("Alertas consultadas correctamente"))
                .andExpect(jsonPath("$.alertas.length()").value(2))
                .andExpect(jsonPath("$.alertas[0].id").value("a-2"))
                .andExpect(jsonPath("$.alertas[0].tipo").value("BAJADA_PRECIO"))
                .andExpect(jsonPath("$.alertas[0].fecha").value("2026-11-26T10:00:00Z"))
                .andExpect(jsonPath("$.alertas[0].leida").value(false))
                .andExpect(jsonPath("$.alertas[0].producto.id").value("p-2"))
                .andExpect(jsonPath("$.alertas[0].producto.nombre").value("Ratón"))
                .andExpect(jsonPath("$.alertas[0].producto.imagen").value("https://img.test/p.png"))
                .andExpect(jsonPath("$.alertas[0].producto.precioAnterior").value(20.00))
                .andExpect(jsonPath("$.alertas[0].producto.precioNuevo").value(15.50))
                .andExpect(jsonPath("$.alertas[1].tipo").value("DISPONIBILIDAD"))
                .andExpect(jsonPath("$.alertas[1].leida").value(true));
    }

    @Test
    @DisplayName("HU529-CP17: un cliente sin alertas recibe 200 con una lista vacía y un mensaje que lo dice")
    void unClienteSinAlertasRecibeUnaListaVacia() throws Exception {
        when(consultaAlertas.consultar(CLIENTE, 0, 10)).thenReturn(pagina());

        mockMvc.perform(get(URL).with(user(CLIENTE).roles("CLIENTE")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.mensaje").value("No tienes alertas"))
                .andExpect(jsonPath("$.alertas.length()").value(0));
    }

    // Producto nuevo (AB#530). PENDIENTE DE CONFIRMAR CON EL EQUIPO: caso HU530-CP20, propuesto.
    @Test
    @DisplayName("HU530-CP20: una alerta de producto nuevo llega con el precio actual del producto y su categoría (id y nombre)")
    void unProductoNuevoLlegaConPrecioActualYCategoria() throws Exception {
        when(consultaAlertas.consultar(CLIENTE, 0, 10)).thenReturn(pagina(
                new AlertaConsultada(new Alerta("a-3", "c-1", "p-3", TipoAlerta.PRODUCTO_NUEVO, HOY, false,
                        new DetalleAlerta("Teclado", "", null, null, "cat-1")), new BigDecimal("59.90"), "Periféricos")));

        mockMvc.perform(get(URL).with(user(CLIENTE).roles("CLIENTE")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.alertas[0].tipo").value("PRODUCTO_NUEVO"))
                .andExpect(jsonPath("$.alertas[0].producto.precioActual").value(59.90))
                .andExpect(jsonPath("$.alertas[0].categoria.id").value("cat-1"))
                .andExpect(jsonPath("$.alertas[0].categoria.nombre").value("Periféricos"));
    }

    @Test
    @DisplayName("HU530-CP20: sin precio actual ni categoría activa, la alerta llega con los dos a null")
    void sinPrecioNiCategoriaLleganANull() throws Exception {
        when(consultaAlertas.consultar(CLIENTE, 0, 10)).thenReturn(pagina(
                new AlertaConsultada(new Alerta("a-3", "c-1", "p-3", TipoAlerta.PRODUCTO_NUEVO, HOY, false,
                        new DetalleAlerta("Teclado", "", null, null, "cat-1")), null, null)));

        mockMvc.perform(get(URL).with(user(CLIENTE).roles("CLIENTE")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.alertas[0].producto.precioActual").value(nullValue()))
                .andExpect(jsonPath("$.alertas[0].categoria").value(nullValue()));
    }

    @Test
    @DisplayName("HU529-CP18: sin sesión no se consultan alertas (401)")
    void sinSesionResponde401() throws Exception {
        mockMvc.perform(get(URL)).andExpect(status().isUnauthorized());
        verifyNoInteractions(consultaAlertas);
    }

    @ParameterizedTest
    @ValueSource(strings = { "VENDEDOR", "ADMINISTRADOR" })
    @DisplayName("HU529-CP18: un usuario que no es cliente no consulta alertas (403 ACCESS_DENIED)")
    void otroRolResponde403(String rol) throws Exception {
        mockMvc.perform(get(URL).with(user(CLIENTE).roles(rol)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ACCESS_DENIED"));
        verifyNoInteractions(consultaAlertas);
    }

    // Marcar como leída (AB#531). PENDIENTE DE CONFIRMAR CON EL EQUIPO: casos HU531-CP05 y CP06, propuestos.
    @Test
    @DisplayName("HU531-CP05: el cliente marca una alerta suya como leída: 200 con un mensaje de éxito y la alerta, ya leída")
    void elClienteMarcaUnaAlertaComoLeida() throws Exception {
        when(gestionAlertas.marcarComoLeida(CLIENTE, "a-1")).thenReturn(new Alerta("a-1", "c-1", "p-1",
                TipoAlerta.DISPONIBILIDAD, HOY, true, new DetalleAlerta("Teclado", "https://img.test/p.png", null, null)));

        mockMvc.perform(patch(URL_LEIDA).with(csrf()).with(user(CLIENTE).roles("CLIENTE")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.mensaje").value("Alerta marcada como leída"))
                .andExpect(jsonPath("$.alerta.id").value("a-1"))
                .andExpect(jsonPath("$.alerta.leida").value(true))
                .andExpect(jsonPath("$.alerta.tipo").value("DISPONIBILIDAD"))
                .andExpect(jsonPath("$.alerta.producto.nombre").value("Teclado"));
    }

    @Test
    @DisplayName("HU531-CP05: marcar una alerta inexistente o de otro cliente devuelve 404 con el código ALERT_NOT_FOUND")
    void unaAlertaAjenaOInexistenteResponde404() throws Exception {
        when(gestionAlertas.marcarComoLeida(CLIENTE, "a-1")).thenThrow(new AlertaNoEncontradaException("La alerta no existe"));

        mockMvc.perform(patch(URL_LEIDA).with(csrf()).with(user(CLIENTE).roles("CLIENTE")))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.mensaje").value("La alerta no existe"))
                .andExpect(jsonPath("$.code").value("ALERT_NOT_FOUND"));
    }

    @Test
    @DisplayName("HU531-CP06: sin sesión no se marcan alertas como leídas (401)")
    void sinSesionNoSeMarcanResponde401() throws Exception {
        mockMvc.perform(patch(URL_LEIDA).with(csrf())).andExpect(status().isUnauthorized());
        verifyNoInteractions(gestionAlertas);
    }

    @ParameterizedTest
    @ValueSource(strings = { "VENDEDOR", "ADMINISTRADOR" })
    @DisplayName("HU531-CP06: un usuario que no es cliente no marca alertas como leídas (403 ACCESS_DENIED)")
    void otroRolNoMarcaResponde403(String rol) throws Exception {
        mockMvc.perform(patch(URL_LEIDA).with(csrf()).with(user(CLIENTE).roles(rol)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ACCESS_DENIED"));
        verifyNoInteractions(gestionAlertas);
    }

    // Eliminar (AB#532). PENDIENTE DE CONFIRMAR CON EL EQUIPO: casos HU532-CP04 y CP05, propuestos.
    // Marcar todas como leídas (AB#530). PENDIENTE DE CONFIRMAR CON EL EQUIPO: caso HU530-CP27, propuesto.
    @Test
    @DisplayName("HU530-CP27: el cliente marca todas sus alertas como leídas: 200 con un mensaje de éxito y cuántas se han marcado")
    void elClienteMarcaTodasComoLeidas() throws Exception {
        when(gestionAlertas.marcarTodasComoLeidas(CLIENTE)).thenReturn(2L);

        mockMvc.perform(patch(URL_TODAS_LEIDAS).with(csrf()).with(user(CLIENTE).roles("CLIENTE")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.mensaje").value("Alertas marcadas como leídas"))
                .andExpect(jsonPath("$.marcadas").value(2));
    }

    @Test
    @DisplayName("HU530-CP27: sin sesión (401) o sin ser cliente (403 ACCESS_DENIED) no se marcan todas como leídas")
    void sinSesionOSinSerClienteNoSeMarcanTodas() throws Exception {
        mockMvc.perform(patch(URL_TODAS_LEIDAS).with(csrf())).andExpect(status().isUnauthorized());
        mockMvc.perform(patch(URL_TODAS_LEIDAS).with(csrf()).with(user(CLIENTE).roles("VENDEDOR")))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ACCESS_DENIED"));
        verifyNoInteractions(gestionAlertas);
    }

    @Test
    @DisplayName("HU532-CP04: el cliente elimina una alerta suya: 200 con un mensaje de éxito")
    void elClienteEliminaUnaAlerta() throws Exception {
        mockMvc.perform(delete(URL_ALERTA).with(csrf()).with(user(CLIENTE).roles("CLIENTE")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.mensaje").value("Alerta eliminada"));
        verify(gestionAlertas).eliminar(CLIENTE, "a-1");
    }

    @Test
    @DisplayName("HU532-CP04: eliminar una alerta inexistente o de otro cliente devuelve 404 con el código ALERT_NOT_FOUND")
    void eliminarUnaAlertaAjenaOInexistenteResponde404() throws Exception {
        doThrow(new AlertaNoEncontradaException("La alerta no existe")).when(gestionAlertas).eliminar(CLIENTE, "a-1");

        mockMvc.perform(delete(URL_ALERTA).with(csrf()).with(user(CLIENTE).roles("CLIENTE")))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.mensaje").value("La alerta no existe"))
                .andExpect(jsonPath("$.code").value("ALERT_NOT_FOUND"));
    }

    @Test
    @DisplayName("HU532-CP05: sin sesión no se eliminan alertas (401)")
    void sinSesionNoSeEliminanResponde401() throws Exception {
        mockMvc.perform(delete(URL_ALERTA).with(csrf())).andExpect(status().isUnauthorized());
        verifyNoInteractions(gestionAlertas);
    }

    @ParameterizedTest
    @ValueSource(strings = { "VENDEDOR", "ADMINISTRADOR" })
    @DisplayName("HU532-CP05: un usuario que no es cliente no elimina alertas (403 ACCESS_DENIED)")
    void otroRolNoEliminaResponde403(String rol) throws Exception {
        mockMvc.perform(delete(URL_ALERTA).with(csrf()).with(user(CLIENTE).roles(rol)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ACCESS_DENIED"));
        verifyNoInteractions(gestionAlertas);
    }

    // Paginación de las alertas, por si un cliente acumula muchas (sin HU: mejora técnica)
    @Test
    @DisplayName("paginación de alertas: page y size llegan al caso de uso desde 0 y la respuesta trae la página desde 1, los totales y las sin leer")
    void laRespuestaTraeLosDatosDePaginacion() throws Exception {
        when(consultaAlertas.consultar(CLIENTE, 1, 2)).thenReturn(new AlertasConsultadas(List.of(
                new AlertaConsultada(new Alerta("a-3", "c-1", "p-3", TipoAlerta.DISPONIBILIDAD, HOY, false,
                        new DetalleAlerta("Monitor", "", null, null)), null, null)), 1, 2, 5, 3));

        mockMvc.perform(get(URL).param("page", "2").param("size", "2").with(user(CLIENTE).roles("CLIENTE")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.mensaje").value("Alertas consultadas correctamente"))
                .andExpect(jsonPath("$.alertas.length()").value(1))
                .andExpect(jsonPath("$.page").value(2))
                .andExpect(jsonPath("$.size").value(2))
                .andExpect(jsonPath("$.totalItems").value(5))
                .andExpect(jsonPath("$.totalPages").value(3))
                .andExpect(jsonPath("$.sinLeer").value(3));
    }

    @Test
    @DisplayName("paginación de alertas: una página posterior a la última llega vacía, pero no dice «No tienes alertas»")
    void unaPaginaPosteriorALaUltimaNoDiceQueNoHayAlertas() throws Exception {
        when(consultaAlertas.consultar(CLIENTE, 4, 10)).thenReturn(new AlertasConsultadas(List.of(), 4, 10, 3, 0));

        mockMvc.perform(get(URL).param("page", "5").with(user(CLIENTE).roles("CLIENTE")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.mensaje").value("Alertas consultadas correctamente"))
                .andExpect(jsonPath("$.alertas.length()").value(0))
                .andExpect(jsonPath("$.totalPages").value(1));
    }

    @ParameterizedTest(name = "consulta {0}")
    @ValueSource(strings = { "?page=0", "?size=0", "?size=51" })
    @DisplayName("paginación de alertas: una página o un tamaño que el caso de uso rechaza responden 400 VALIDATION_ERROR")
    void unaPaginaInvalidaResponde400(String consulta) throws Exception {
        when(consultaAlertas.consultar(eq(CLIENTE), anyInt(), anyInt()))
                .thenThrow(new AlertaInvalidaException("detalle interno"));

        mockMvc.perform(get(URL + consulta).with(user(CLIENTE).roles("CLIENTE")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.mensaje").value("La petición de alertas no es válida"));
    }

    private static AlertasConsultadas pagina(AlertaConsultada... alertas) {
        return new AlertasConsultadas(List.of(alertas), 0, 10, alertas.length, 0);
    }
}
