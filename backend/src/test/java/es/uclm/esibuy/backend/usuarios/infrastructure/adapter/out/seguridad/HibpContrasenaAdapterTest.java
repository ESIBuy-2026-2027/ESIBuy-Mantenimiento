package es.uclm.esibuy.backend.usuarios.infrastructure.adapter.out.seguridad;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.io.IOException;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import es.uclm.esibuy.backend.usuarios.application.port.out.exception.ComprobacionContrasenaException;

class HibpContrasenaAdapterTest {

    private static final String SUFIJO_PASSWORD = "1E4C9B93F3F0682250B6CF8331B7EE68FD8";

    private final HttpClient httpClient = mock(HttpClient.class);
    private final HttpResponse<String> response = mock(HttpResponse.class);
    private final HibpContrasenaAdapter adapter = new HibpContrasenaAdapter(httpClient);

    @AfterEach
    void limpiarInterrupcionDelHilo() {
        Thread.interrupted();
    }

    @Test
    @DisplayName("Envía únicamente el prefijo SHA-1 y detecta una contraseña comprometida")
    void detectaContrasenaComprometidaMedianteElPrefijo() throws Exception {
        when(response.statusCode()).thenReturn(200);
        when(response.body()).thenReturn(SUFIJO_PASSWORD + ":2");
        when(httpClient.send(any(HttpRequest.class), org.mockito.ArgumentMatchers.<HttpResponse.BodyHandler<String>>any())).thenReturn(response);

        assertTrue(adapter.estaComprometida("password"));

        org.mockito.ArgumentCaptor<HttpRequest> request = org.mockito.ArgumentCaptor.forClass(HttpRequest.class);
        org.mockito.Mockito.verify(httpClient).send(request.capture(), any(HttpResponse.BodyHandler.class));
        assertTrue(request.getValue().uri().toString().endsWith("/5BAA6"));
        assertTrue(request.getValue().uri().toString().contains("/range/"));
        assertEquals("GET", request.getValue().method());
        assertEquals("text/plain", request.getValue().headers().firstValue("Accept").orElse(""));
    }

    @Test
    @DisplayName("Devuelve false cuando el sufijo de la contraseña no aparece en la respuesta")
    void devuelveFalseCuandoNoEstaComprometida() throws Exception {
        when(response.statusCode()).thenReturn(200);
        when(response.body()).thenReturn("00000000000000000000000000000000000:1");
        when(httpClient.send(any(HttpRequest.class), any(HttpResponse.BodyHandler.class))).thenReturn(response);

        assertFalse(adapter.estaComprometida("password"));
    }

    @Test
    @DisplayName("Rechaza respuestas HTTP distintas de 200")
    void rechazaRespuestaHttpNoExitosa() throws Exception {
        when(response.statusCode()).thenReturn(503);
        when(httpClient.send(any(HttpRequest.class), any(HttpResponse.BodyHandler.class))).thenReturn(response);

        assertThrows(ComprobacionContrasenaException.class, () -> adapter.estaComprometida("password"));
    }

    @Test
    @DisplayName("Traduce los errores de conexión a la excepción del adaptador")
    void traduceErrorDeConexion() throws Exception {
        when(httpClient.send(any(HttpRequest.class), any(HttpResponse.BodyHandler.class)))
                .thenThrow(new IOException("sin conexión"));

        assertThrows(ComprobacionContrasenaException.class, () -> adapter.estaComprometida("password"));
    }

    @Test
    @DisplayName("Restaura el indicador de interrupción cuando se interrumpe la consulta")
    void restauraLaInterrupcionDelHilo() throws Exception {
        when(httpClient.send(any(HttpRequest.class), any(HttpResponse.BodyHandler.class)))
                .thenThrow(new InterruptedException("interrumpido"));

        assertThrows(ComprobacionContrasenaException.class, () -> adapter.estaComprometida("password"));
        assertTrue(Thread.currentThread().isInterrupted());
    }

    @Test
    @DisplayName("Rechaza una respuesta vacía o con líneas de formato inválido")
    void rechazaRespuestaVaciaOMalFormada() throws Exception {
        when(response.statusCode()).thenReturn(200);
        when(httpClient.send(any(HttpRequest.class), any(HttpResponse.BodyHandler.class))).thenReturn(response);

        when(response.body()).thenReturn("  ");
        assertThrows(ComprobacionContrasenaException.class, () -> adapter.estaComprometida("password"));

        when(response.body()).thenReturn("respuesta-invalida");
        assertThrows(ComprobacionContrasenaException.class, () -> adapter.estaComprometida("password"));
    }
    @Test
    @DisplayName("Ignora líneas vacías y contraseñas con frecuencia cero")
    void ignoraLineasVaciasYFrecuenciaCero() throws Exception {
        when(response.statusCode()).thenReturn(200);
        when(response.body()).thenReturn("\\n00000000000000000000000000000000000:4\\n"
                + SUFIJO_PASSWORD + ":0\\n");
        when(httpClient.send(any(HttpRequest.class), any(HttpResponse.BodyHandler.class))).thenReturn(response);

        assertFalse(adapter.estaComprometida("password"));
    }

    @Test
    @DisplayName("Compara el sufijo sin distinguir entre mayúsculas y minúsculas")
    void comparaSufijoSinDistinguirMayusculas() throws Exception {
        when(response.statusCode()).thenReturn(200);
        when(response.body()).thenReturn(SUFIJO_PASSWORD.toLowerCase() + ":1");
        when(httpClient.send(any(HttpRequest.class), any(HttpResponse.BodyHandler.class))).thenReturn(response);

        assertTrue(adapter.estaComprometida("password"));
    }

    @Test
    @DisplayName("Rechaza frecuencias que exceden el rango numérico admitido")
    void rechazaFrecuenciaFueraDeRango() throws Exception {
        when(response.statusCode()).thenReturn(200);
        when(response.body()).thenReturn(SUFIJO_PASSWORD + ":9223372036854775808");
        when(httpClient.send(any(HttpRequest.class), any(HttpResponse.BodyHandler.class))).thenReturn(response);

        assertThrows(ComprobacionContrasenaException.class,
                () -> adapter.estaComprometida("password"));
    }

}
