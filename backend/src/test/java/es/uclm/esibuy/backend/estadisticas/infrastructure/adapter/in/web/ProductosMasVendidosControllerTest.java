package es.uclm.esibuy.backend.estadisticas.infrastructure.adapter.in.web;

import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import es.uclm.esibuy.backend.estadisticas.application.port.in.ProductosMasVendidosUseCase;
import es.uclm.esibuy.backend.estadisticas.application.port.in.ProductosMasVendidosUseCase.ProductoMasVendido;
import es.uclm.esibuy.backend.shared.config.JacksonConfig;
import es.uclm.esibuy.backend.shared.config.SecurityConfig;

@WebMvcTest(ProductosMasVendidosController.class)
@Import({SecurityConfig.class, JacksonConfig.class})
class ProductosMasVendidosControllerTest {

    private static final String URL = "/api/products/mas-vendidos";

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private ProductosMasVendidosUseCase productosMasVendidos;

    @Test
    @DisplayName("El endpoint público devuelve solo los datos necesarios del ranking")
    void sinSesionDevuelveElRankingSinDatosComerciales() throws Exception {
        when(productosMasVendidos.consultar())
                .thenReturn(List.of(new ProductoMasVendido("p-1", "Auriculares", "auriculares.jpg", 12)));

        mockMvc.perform(get(URL))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].productoId").value("p-1"))
                .andExpect(jsonPath("$[0].nombre").value("Auriculares"))
                .andExpect(jsonPath("$[0].imagen").value("auriculares.jpg"))
                .andExpect(jsonPath("$[0].unidades").value(12))
                .andExpect(jsonPath("$[0].ingresos").doesNotExist())
                .andExpect(jsonPath("$[0].nombreVendedor").doesNotExist());

        verify(productosMasVendidos).consultar();
    }
}
