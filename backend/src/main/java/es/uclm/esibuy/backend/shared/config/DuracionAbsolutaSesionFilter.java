package es.uclm.esibuy.backend.shared.config;

import java.io.IOException;
import java.time.Duration;
import java.time.Instant;

import org.springframework.web.filter.OncePerRequestFilter;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

/**
 * Aplica el límite absoluto de ocho horas a las sesiones autenticadas.
 * Las sesiones temporales del flujo MFA no llevan la marca de inicio y no se ven afectadas.
 */
public class DuracionAbsolutaSesionFilter extends OncePerRequestFilter {

    public static final String ATRIBUTO_INICIO_SESION = "esibuy.session.authenticatedAt";
    private static final Duration DURACION_MAXIMA = Duration.ofHours(8);

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain) throws ServletException, IOException {
        HttpSession session = request.getSession(false);
        if (session != null) {
            Object inicio = session.getAttribute(ATRIBUTO_INICIO_SESION);
            if (inicio instanceof Instant instante
                    && !Instant.now().isBefore(instante.plus(DURACION_MAXIMA))) {
                session.invalidate();
                response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
                return;
            }
        }
        filterChain.doFilter(request, response);
    }
}
