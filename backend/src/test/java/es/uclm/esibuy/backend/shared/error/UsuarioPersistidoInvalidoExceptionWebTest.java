package es.uclm.esibuy.backend.shared.error;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.test.web.servlet.MockMvc;

import es.uclm.esibuy.backend.usuarios.domain.exception.MotivoRechazo;
import es.uclm.esibuy.backend.usuarios.domain.exception.UsuarioInvalidoException;
import es.uclm.esibuy.backend.usuarios.infrastructure.adapter.out.persistence.UsuarioPersistidoInvalidoException;

/**
 * Comprueba que una causa de dominio conservada para diagnóstico no se expone
 * como un error de validación del cliente cuando procede de MongoDB.
 */
@WebMvcTest(UsuarioPersistidoInvalidoExceptionWebTest.ControladorDePrueba.class)
@Import(ManejadorGlobalErrores.class)
class UsuarioPersistidoInvalidoExceptionWebTest {

    @Autowired
    private MockMvc mockMvc;

    @Test
    void usuarioPersistidoInvalidoRespondeComoErrorInternoYNoComoDniInvalido() throws Exception {
        mockMvc.perform(get("/prueba/usuario-persistido-invalido").with(user("prueba")))
                .andExpect(status().isInternalServerError())
                .andExpect(jsonPath("$.mensaje").value("No se ha podido completar la operación"))
                .andExpect(jsonPath("$.code").value("INTERNAL_SERVER_ERROR"));
    }

    @Test
    void dniInvalidoEnUnaPeticionSigueRespondiendoComoErrorDeCliente() throws Exception {
        mockMvc.perform(get("/prueba/dni-invalido").with(user("prueba")))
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
