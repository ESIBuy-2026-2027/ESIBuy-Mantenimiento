package es.uclm.esibuy.backend.usuarios.domain.model;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;

import es.uclm.esibuy.backend.usuarios.domain.exception.ClienteYaPremiumException;
import es.uclm.esibuy.backend.usuarios.domain.exception.ClienteNoPremiumException;
import es.uclm.esibuy.backend.usuarios.domain.exception.MotivoRechazo;
import es.uclm.esibuy.backend.usuarios.domain.exception.UsuarioInvalidoException;

public class Usuario {

    private static final int MAX_INTENTOS = 5;
    private static final Duration DURACION_BLOQUEO_BASE = Duration.ofMinutes(15);
    private static final Duration DURACION_BLOQUEO_MAXIMA = Duration.ofHours(24);
    private static final int MAYORIA_EDAD = 18;
    private static final String ESTADO_ACTIVO = "ACTIVO";

    private final String id;
    private DatosPersonales datosPersonales;
    private PerfilUsuario perfil; // datos propios del rol: DatosCliente, DatosVendedor o null
    private final ConsentimientoPrivacidad consentimiento;
    private final Email email;
    private String passwordHash;
    private final Rol rol;
    private Instant fechaAlta;
    private String estado;
    private int intentosFallidos; // intentos de login fallidos seguidos
    private Instant bloqueadoHasta; // bloqueo temporal por intentos; null = sin bloqueo
    private int bloqueosConsecutivos; // nivel de progresión; se conserva entre bloqueos y se reinicia al autenticar
    private boolean emailOtpEnabled = false; // true = el usuario puede usar OTP por email; false = no puede
    private boolean authenticatorEnabled = false; // true = el usuario puede usar OTP por app de autenticación; false =
                                                  // no puede

    public Usuario(String id, DatosPersonales datosPersonales, Email email,
            String passwordHash, Rol rol, PerfilUsuario perfil, ConsentimientoPrivacidad consentimiento) {
        this.id = id;
        this.datosPersonales = exigirNoNulo(datosPersonales, "Los datos personales son obligatorios");
        this.email = exigirNoNulo(email, "El email es obligatorio");
        this.passwordHash = exigirTexto(passwordHash, "La contraseña es obligatoria");
        this.rol = exigirNoNulo(rol, "El rol es obligatorio");
        this.perfil = exigirPerfilCoherente(this.rol, perfil);
        this.consentimiento = consentimiento;
        this.estado = "PENDIENTE";
        this.intentosFallidos = 0;
    }

    public void restaurarEstado(String estado) {
        if (estado != null) {
            this.estado = estado;
        }
    }

    // Edición de los datos por un administrador (HU22). El email, el rol y la
    // contraseña no cambian por aquí.
    public void modificarDatos(DatosPersonales datosPersonales, PerfilUsuario nuevoPerfil, LocalDate hoy) {
        // Se comprueba antes de asignar: si algo falla, el usuario se queda como
        // estaba.
        DatosPersonales personales = exigirNoNulo(datosPersonales, "Los datos personales son obligatorios");
        PerfilUsuario perfilCoherente = exigirPerfilCoherente(rol, nuevoPerfil);
        // Al editar, un vendedor siempre lleva sus datos: si no, se borrarían los que
        // tiene (T241).
        if (rol == Rol.VENDEDOR && !(perfilCoherente instanceof DatosVendedor)) {
            throw new UsuarioInvalidoException("Un vendedor debe tener datos de vendedor");
        }
        if (perfilCoherente instanceof DatosCliente datosCliente) {
            exigirMayoriaDeEdad(datosCliente, hoy);
        }
        this.datosPersonales = personales;
        this.perfil = perfilCoherente;
    }

    // Paso a Premium del propio cliente (HU45, T422). Solo cambia el tipo: el DNI,
    // la fecha y el teléfono se conservan.
    public void pasarAPremium() {
        if (!(perfil instanceof DatosCliente(TipoCliente tipoCliente, Dni dni, LocalDate fechaNacimiento, Telefono telefono))) {
            throw new UsuarioInvalidoException("Solo un cliente puede pasar a Premium");
        }

        if (tipoCliente == TipoCliente.PREMIUM) {
            throw new ClienteYaPremiumException("El cliente ya es Premium");
        }

        this.perfil = new DatosCliente(
                TipoCliente.PREMIUM,
                dni,
                fechaNacimiento,
                telefono);
    }

    // Cancelación de Premium (CLI-02): conserva todos los datos del cliente y cambia únicamente su tipo.
    public void cancelarPremium() {
        if (!(perfil instanceof DatosCliente(TipoCliente tipoCliente, Dni dni, LocalDate fechaNacimiento, Telefono telefono))) {
            throw new UsuarioInvalidoException("Solo un cliente puede cancelar Premium");
        }
        if (tipoCliente != TipoCliente.PREMIUM) {
            throw new ClienteNoPremiumException("El cliente no tiene una suscripción Premium");
        }
        this.perfil = new DatosCliente(TipoCliente.ESTANDAR, dni, fechaNacimiento, telefono);
    }

    public static Usuario nuevoCliente(DatosPersonales datosPersonales, Email email, String passwordHash,
            DatosCliente datosCliente, ConsentimientoPrivacidad consentimiento, LocalDate hoy) {
        exigirMayoriaDeEdad(datosCliente, hoy);
        return new Usuario(null, datosPersonales, email, passwordHash, Rol.CLIENTE, datosCliente, consentimiento);
    }

    // El vendedor no tiene fecha de nacimiento: no hay mayoría de edad que
    // comprobar (T241).
    public static Usuario nuevoVendedor(DatosPersonales datosPersonales, Email email, String passwordHash,
            DatosVendedor datosVendedor, ConsentimientoPrivacidad consentimiento) {
        exigirNoNulo(datosVendedor, "Un vendedor debe tener datos de vendedor");
        return new Usuario(null, datosPersonales, email, passwordHash, Rol.VENDEDOR, datosVendedor, consentimiento);
    }

    private static void exigirMayoriaDeEdad(DatosCliente datosCliente, LocalDate hoy) {
        if (datosCliente.fechaNacimiento().plusYears(MAYORIA_EDAD).isAfter(hoy)) {
            throw new UsuarioInvalidoException(MotivoRechazo.MENOR_DE_EDAD, "El cliente debe ser mayor de edad");
        }
    }

    public static Usuario nuevoAdministrador(DatosPersonales datosPersonales, Email email, String passwordHash) {
        // A un administrador no le exigimos DatosCliente ni ConsentimientoPrivacidad
        Usuario admin = new Usuario(null, datosPersonales, email, passwordHash, Rol.ADMINISTRADOR, null, null);
        admin.restaurarEstado(ESTADO_ACTIVO); // Nace activo directamente
        return admin;
    }

    // Un cliente lleva siempre DatosCliente; un vendedor o un administrador pueden
    // no tener perfil
    // (cuentas anteriores a la T241 o creadas por un administrador).
    private static PerfilUsuario exigirPerfilCoherente(Rol rol, PerfilUsuario perfil) {
        boolean esCliente = rol == Rol.CLIENTE;
        if (esCliente && !(perfil instanceof DatosCliente)) {
            throw new UsuarioInvalidoException("Un cliente debe tener datos de cliente");
        }
        if (!esCliente && perfil instanceof DatosCliente) {
            throw new UsuarioInvalidoException("Solo los clientes tienen datos de cliente");
        }

        if (rol != Rol.VENDEDOR && perfil instanceof DatosVendedor) {
            throw new UsuarioInvalidoException("Solo los vendedores tienen datos de vendedor");
        }
        return perfil;
    }

    private static <T> T exigirNoNulo(T valor, String mensaje) {
        if (valor == null) {
            throw new UsuarioInvalidoException(mensaje);
        }
        return valor;
    }

    private static String exigirTexto(String valor, String mensaje) {
        if (valor == null || valor.isBlank()) {
            throw new UsuarioInvalidoException(mensaje);
        }
        return valor;
    }

    public String getId() {
        return id;
    }

    public DatosPersonales getDatosPersonales() {
        return datosPersonales;
    }

    public DatosCliente getDatosCliente() {
        return perfil instanceof DatosCliente cliente ? cliente : null;
    }

    public DatosVendedor getDatosVendedor() {
        return perfil instanceof DatosVendedor vendedor ? vendedor : null;
    }

    public Email getEmail() {
        return email;
    }

    public String getPasswordHash() {
        return passwordHash;
    }

    public Rol getRol() {
        return rol;
    }

    public ConsentimientoPrivacidad getConsentimiento() {
        return consentimiento;
    }

    public Instant getFechaAlta() {
        return fechaAlta;
    }

    public String getEstado() {
        return estado;
    }

    public boolean estaActivo() {
        return ESTADO_ACTIVO.equals(estado);
    }

    public void bloquear() {
        estado = "BLOQUEADO";
    }

    public void activar() {
        estado = ESTADO_ACTIVO;
    }

    public void registrarIntentoFallido(Instant ahora) {
        // Un bloqueo ya caducado es una serie cerrada: el fallo nuevo empieza a contar
        // desde cero
        // (fallos de la demo del Sprint 1: antes cada fallo tras el bloqueo volvía a
        // bloquear 15 minutos).
        if (bloqueadoHasta != null && !ahora.isBefore(bloqueadoHasta)) {
            // El bloqueo anterior ha expirado: comienza una nueva serie de intentos,
            // pero se conserva el nivel para aplicar una duración creciente.
            intentosFallidos = 0;
            bloqueadoHasta = null;
        }
        intentosFallidos++;
        if (intentosFallidos >= MAX_INTENTOS) {
            bloqueosConsecutivos++;
            long multiplicador = 1L << Math.min(bloqueosConsecutivos - 1, 10);
            Duration duracion = DURACION_BLOQUEO_BASE.multipliedBy(multiplicador);
            if (duracion.compareTo(DURACION_BLOQUEO_MAXIMA) > 0) {
                duracion = DURACION_BLOQUEO_MAXIMA;
            }
            bloqueadoHasta = ahora.plus(duracion);
        }
    }

    // Al completar el login (paso 3) y al caducar un bloqueo: la cuenta vuelve a
    // tener sus 5 intentos
    public void reiniciarIntentos() {
        intentosFallidos = 0;
        bloqueadoHasta = null;
        bloqueosConsecutivos = 0;
    }

    // Cambio de contraseña (HU3). Recibe el hash ya calculado: hashear y validar la
    // política es cosa del servicio.
    // Se valida antes de asignar: si el hash no es válido, el usuario se queda como
    // estaba.
    public void cambiarContrasena(String nuevoHash) {
        passwordHash = exigirTexto(nuevoHash, "La contraseña es obligatoria");
        reiniciarIntentos();
    }

    public boolean tieneBloqueoPorIntentos(Instant ahora) {
        return bloqueadoHasta != null && ahora.isBefore(bloqueadoHasta);
    }

    public int getIntentosFallidos() {
        return intentosFallidos;
    }

    public Instant getBloqueadoHasta() {
        return bloqueadoHasta;
    }

    public boolean isEmailOtpEnabled() {
        return emailOtpEnabled;
    }

    public boolean isAuthenticatorEnabled() {
        return authenticatorEnabled;
    }

    // Usamos esta operación para obligar a que se restauren a la vez los dos
    // parámetros, además de ser más descriptivos pese a ser dos setters
    public void restaurarBloqueoPorIntentos(int intentosFallidos, Instant bloqueadoHasta) {
        restaurarBloqueoPorIntentos(intentosFallidos, bloqueadoHasta, 0);
    }

    public void restaurarBloqueoPorIntentos(
            int intentosFallidos, Instant bloqueadoHasta, int bloqueosConsecutivos) {
        this.intentosFallidos = Math.max(0, intentosFallidos);
        this.bloqueadoHasta = bloqueadoHasta;
        this.bloqueosConsecutivos = Math.max(0, bloqueosConsecutivos);
    }

    public int getBloqueosConsecutivos() {
        return bloqueosConsecutivos;
    }

    public void restaurarFechaAlta(Instant fechaAlta) {
        this.fechaAlta = fechaAlta;
    }

    public boolean estaPendiente() {
        return "PENDIENTE".equals(this.estado);
    }

    public void activarEmailOtp() {
        this.emailOtpEnabled = true;
    }

    public void desactivarEmailOtp() {
        this.emailOtpEnabled = false;
    }

    public void activarAuthenticator() {
        this.authenticatorEnabled = true;
    }

    public void desactivarAuthenticator() {
        this.authenticatorEnabled = false;
    }

    public void restaurarPreferenciasSeguridad(
            boolean emailOtpEnabled,
            boolean authenticatorEnabled) {
        this.emailOtpEnabled = emailOtpEnabled;
        this.authenticatorEnabled = authenticatorEnabled;
    }

    public void actualizarPreferenciasSeguridad(
            boolean emailOtpEnabled,
            boolean authenticatorEnabled) {
        restaurarPreferenciasSeguridad(emailOtpEnabled, authenticatorEnabled);
    }
}
