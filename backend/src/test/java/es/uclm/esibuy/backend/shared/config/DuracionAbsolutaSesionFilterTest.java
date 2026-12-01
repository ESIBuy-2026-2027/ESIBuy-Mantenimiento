package es.uclm.esibuy.backend.shared.config;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.Instant;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.mock.web.MockHttpSession;

class DuracionAbsolutaSesionFilterTest {

    private final DuracionAbsolutaSesionFilter filter = new DuracionAbsolutaSesionFilter();

    @Test
    @DisplayName("Seguridad: una sesión autenticada con más de ocho horas se invalida")
    void invalidaSesionAlSuperarOchoHoras() throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest();
        MockHttpSession session = new MockHttpSession();
        session.setAttribute(DuracionAbsolutaSesionFilter.ATRIBUTO_INICIO_SESION,
                Instant.now().minusSeconds(8 * 60 * 60 + 1));
        request.setSession(session);
        MockHttpServletResponse response = new MockHttpServletResponse();

        filter.doFilter(request, response, new MockFilterChain());

        assertEquals(401, response.getStatus());
        assertTrue(session.isInvalid());
    }

    @Test
    @DisplayName("Seguridad: una sesión dentro de las ocho horas continúa")
    void permiteSesionDentroDelLimiteAbsoluto() throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest();
        MockHttpSession session = new MockHttpSession();
        session.setAttribute(DuracionAbsolutaSesionFilter.ATRIBUTO_INICIO_SESION, Instant.now());
        request.setSession(session);
        MockHttpServletResponse response = new MockHttpServletResponse();

        filter.doFilter(request, response, new MockFilterChain());

        assertEquals(200, response.getStatus());
        assertFalse(session.isInvalid());
    }
}
