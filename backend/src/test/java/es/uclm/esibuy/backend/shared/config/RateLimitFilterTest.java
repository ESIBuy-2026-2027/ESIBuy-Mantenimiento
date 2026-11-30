package es.uclm.esibuy.backend.shared.config;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.when;

import java.util.HashMap;
import java.util.Map;

import org.bson.Document;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.data.mongodb.core.FindAndModifyOptions;
import org.springframework.data.mongodb.core.IndexOperations;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.index.Index;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.mock.web.MockFilterChain;

import com.fasterxml.jackson.databind.ObjectMapper;

class RateLimitFilterTest {

    private MongoTemplate mongo;
    private RateLimitFilter filter;
    private final Map<String, Integer> contadores = new HashMap<>();

    @BeforeEach
    void preparar() {
        mongo = org.mockito.Mockito.mock(MongoTemplate.class);
        IndexOperations indices = org.mockito.Mockito.mock(IndexOperations.class);
        when(mongo.indexOps(anyString())).thenReturn(indices);
        doNothing().when(indices).ensureIndex(any(Index.class));
        when(mongo.findAndModify(any(Query.class), any(Update.class), any(FindAndModifyOptions.class),
                eq(Document.class), eq("security_rate_limits"))).thenAnswer(invocacion -> {
                    Query query = invocacion.getArgument(0);
                    String id = query.getQueryObject().getString("_id");
                    int cuenta = contadores.merge(id, 1, Integer::sum);
                    return new Document("_id", id).append("count", cuenta);
                });
        filter = new RateLimitFilter(mongo, new ObjectMapper());
    }

    @Test
    @DisplayName("Seguridad: el sexto intento de login en cinco minutos devuelve 429 y Retry-After")
    void limitaLoginPorIpYUsuario() throws Exception {
        MockHttpServletResponse ultimaRespuesta = null;
        for (int i = 0; i < 6; i++) {
            MockHttpServletRequest request = peticion("/api/auth/login",
                    "{\"email\":\"persona@esibuy.test\",\"password\":\"incorrecta\"}");
            MockHttpServletResponse response = new MockHttpServletResponse();
            filter.doFilter(request, response, new MockFilterChain());
            ultimaRespuesta = response;
        }

        assertEquals(429, ultimaRespuesta.getStatus());
        org.junit.jupiter.api.Assertions.assertNotNull(ultimaRespuesta.getHeader("Retry-After"));
    }

    @Test
    @DisplayName("Seguridad: el cuarto envío de recuperación por hora devuelve 429")
    void limitaEnviosOtpPorHora() throws Exception {
        MockHttpServletResponse ultimaRespuesta = null;
        for (int i = 0; i < 4; i++) {
            MockHttpServletRequest request = peticion("/api/auth/password-recovery",
                    "{\"email\":\"persona@esibuy.test\"}");
            MockHttpServletResponse response = new MockHttpServletResponse();
            filter.doFilter(request, response, new MockFilterChain());
            ultimaRespuesta = response;
        }

        assertEquals(429, ultimaRespuesta.getStatus());
        org.junit.jupiter.api.Assertions.assertNotNull(ultimaRespuesta.getHeader("Retry-After"));
    }

    private static MockHttpServletRequest peticion(String ruta, String cuerpo) {
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.setMethod("POST");
        request.setRequestURI(ruta);
        request.setRemoteAddr("192.0.2.10");
        request.setContentType("application/json");
        request.setContent(cuerpo.getBytes(java.nio.charset.StandardCharsets.UTF_8));
        return request;
    }
}
