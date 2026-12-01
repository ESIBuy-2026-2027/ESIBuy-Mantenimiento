package es.uclm.esibuy.backend.shared.error;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import es.uclm.esibuy.backend.usuarios.domain.exception.MotivoRechazo;
import es.uclm.esibuy.backend.usuarios.domain.exception.UsuarioInvalidoException;
import es.uclm.esibuy.backend.usuarios.infrastructure.adapter.out.persistence.UsuarioPersistidoInvalidoException;

/**
 * Comprueba que una causa de dominio conservada para diagnóstico no se expone
 * como un error de validación del cliente cuando procede de MongoDB.
 */
class UsuarioPersistidoInvalidoExceptionWebTest {

    private MockMvc mockMvc;

    // Prueba aislada del advice: no necesita levantar el contexto completo de Spring.
    @BeforeEach
    void configurarMockMvc() {
        mockMvc = MockMvcBuilders.standaloneSetup(new ControladorDePrueba())
                .setControllerAdvice(new ManejadorGlobalErrores())
                .build();
    }

    @Test
    void usuarioPersistidoInvalidoRespondeComoErrorInternoYNoComoDniInvalido() throws Exception {
        mockMvc.perform(get("/prueba/usuario-persistido-invalido"))
                .andExpect(status().isInternalServerError())
                .andExpect(jsonPath("$.mensaje").value("No se ha podido completar la operación"))
                .andExpect(jsonPath("$.code").value("INTERNAL_SERVER_ERROR"));
    }

    @Test
    void dniInvalidoEnUnaPeticionSigueRespondiendoComoErrorDeCliente() throws Exception {
        mockMvc.perform(get("/prueba/dni-invalido"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_DNI"));
    }

    @RestController
    static class ControladorDePrueba {

        @GetMapping("/prueba/usuario-persistido-invalido")
        void usuarioPersistidoInvalido() {
            throw new UsuarioPersistidoInvalidoException(
                    "id-prueba",
                    new UsuarioInvalidoException(MotivoRechazo.DNI_INVALIDO, "DNI obligatorio"));
        }

        @GetMapping("/prueba/dni-invalido")
        void dniInvalido() {
            throw new UsuarioInvalidoException(MotivoRechazo.DNI_INVALIDO, "DNI obligatorio");
        }
    }
}
