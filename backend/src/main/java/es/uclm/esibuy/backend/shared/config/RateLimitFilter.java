package es.uclm.esibuy.backend.shared.config;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Duration;
import java.time.Instant;
import java.util.HexFormat;
import java.util.Locale;

import org.bson.Document;
import org.springframework.data.mongodb.core.FindAndModifyOptions;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.index.Index;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.web.filter.OncePerRequestFilter;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import jakarta.servlet.ReadListener;
import jakarta.servlet.ServletInputStream;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletRequestWrapper;
import jakarta.servlet.http.HttpServletResponse;
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.io.ByteArrayOutputStream;

/**
 * Límites distribuidos de autenticación respaldados por MongoDB.
 * Los identificadores se guardan como SHA-256; no se persisten IP ni correos en
 * claro.
 */
public class RateLimitFilter extends OncePerRequestFilter {

    private static final String COLECCION = "security_rate_limits";
    private static final int LOGIN_MAXIMO = 5;
    private static final Duration LOGIN_VENTANA = Duration.ofMinutes(5);
    private static final int OTP_HORA_MAXIMO = 3;
    private static final Duration OTP_HORA = Duration.ofHours(1);
    private static final int OTP_DIA_MAXIMO = 10;
    private static final Duration OTP_DIA = Duration.ofDays(1);

    private final MongoTemplate mongo;
    private final JsonMapper json;

    public RateLimitFilter(MongoTemplate mongo, JsonMapper json) {
        this.mongo = mongo;
        this.json = json;
        mongo.indexOps(COLECCION).createIndex(
                new Index().on("expiresAt", Sort.Direction.ASC).expire(Duration.ZERO));
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        if (!"POST".equalsIgnoreCase(request.getMethod()))
            return true;
        String path = request.getRequestURI();
        return !"/api/auth/login".equals(path)
                && !"/api/auth/password-recovery".equals(path);
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request, HttpServletResponse response, jakarta.servlet.FilterChain chain)
            throws ServletException, IOException {
        byte[] body = readBody(request);
        JsonNode payload = null;
        try {
            payload = json.readTree(body);
        } catch (Exception ignored) {
            // Se mantiene la petición original para que la validación del controlador
            // responda.
        }

        JsonNode emailNode = payload == null ? null : payload.get("email");
        String email = emailNode == null || !emailNode.isString()
                ? "unknown"
                : emailNode.asString().trim().toLowerCase(Locale.ROOT);
        Instant now = Instant.now();

        if ("/api/auth/login".equals(request.getRequestURI())) {
            String ip = request.getRemoteAddr();
            String key = "login:" + ip + ":" + email;
            long retry = registrar(key, LOGIN_VENTANA, now, LOGIN_MAXIMO);
            if (retry > 0) {
                responder429(response, retry, "Demasiados intentos de inicio de sesión");
                return;
            }
        } else {
            // El endpoint de recuperación envía un código de un solo uso por correo.
            long retryHora = registrar("otp-hour:" + email, OTP_HORA, now, OTP_HORA_MAXIMO);
            long retryDia = registrar("otp-day:" + email, OTP_DIA, now, OTP_DIA_MAXIMO);
            long retry = Math.max(retryHora, retryDia);
            if (retry > 0) {
                responder429(response, retry, "Se ha alcanzado el límite de solicitudes de código");
                return;
            }
        }

        chain.doFilter(new CuerpoRepetibleRequest(request, body), response);
    }

    private long registrar(String scope, Duration ventana, Instant ahora, int maximo) {
        long ventanaSegundos = ventana.getSeconds();
        long inicioVentana = (ahora.getEpochSecond() / ventanaSegundos) * ventanaSegundos;
        String id = sha256(scope + ":" + inicioVentana);
        Instant expiracion = Instant.ofEpochSecond(inicioVentana).plus(ventana);
        Document contador = mongo.findAndModify(
                Query.query(Criteria.where("_id").is(id)),
                new Update().inc("count", 1).setOnInsert("expiresAt", expiracion),
                FindAndModifyOptions.options().upsert(true).returnNew(true),
                Document.class,
                COLECCION);
        int cuenta = contador == null ? 1 : contador.getInteger("count", 1);
        if (cuenta <= maximo)
            return 0;
        return Math.max(1, expiracion.getEpochSecond() - ahora.getEpochSecond());
    }

    private static String sha256(String valor) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
                    .digest(valor.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 no está disponible", e);
        }
    }

    private static byte[] readBody(HttpServletRequest request) throws IOException {
        ByteArrayOutputStream output = new ByteArrayOutputStream();
        request.getInputStream().transferTo(output);
        return output.toByteArray();
    }

    private static void responder429(HttpServletResponse response, long retryAfter, String mensaje)
            throws IOException {
        response.setStatus(429);
        response.setHeader("Retry-After", Long.toString(retryAfter));
        response.setContentType("application/json");
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
        response.getWriter().write("{\"code\":\"RATE_LIMITED\",\"message\":\""
                + mensaje + "\"}");
    }

    private static final class CuerpoRepetibleRequest extends HttpServletRequestWrapper {
        private final byte[] body;

        private CuerpoRepetibleRequest(HttpServletRequest request, byte[] body) {
            super(request);
            this.body = body;
        }

        @Override
        public ServletInputStream getInputStream() {
            ByteArrayInputStream input = new ByteArrayInputStream(body);
            return new ServletInputStream() {
                @Override
                public int read() {
                    return input.read();
                }

                @Override
                public boolean isFinished() {
                    return input.available() == 0;
                }

                @Override
                public boolean isReady() {
                    return true;
                }

                @Override
                public void setReadListener(ReadListener listener) {
                    throw new UnsupportedOperationException("Lectura asíncrona no soportada");
                }
            };
        }

        @Override
        public BufferedReader getReader() {
            return new BufferedReader(new InputStreamReader(getInputStream(), StandardCharsets.UTF_8));
        }
    }
}
