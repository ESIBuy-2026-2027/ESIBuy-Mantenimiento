package es.uclm.esibuy.backend.alertas.infrastructure.adapter.in.web;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import es.uclm.esibuy.backend.alertas.application.port.in.ConsultaAlertasUseCase;
import es.uclm.esibuy.backend.alertas.application.port.in.GestionAlertasUseCase;

/**
 * Adaptador de entrada web de las alertas del cliente: {@code GET /api/customer/alerts} devuelve las alertas de su
 * cuenta (AB#529), {@code PATCH /api/customer/alerts/{id}/read} marca una como leída (AB#531),
 * {@code PATCH /api/customer/alerts/read} marca todas como leídas (AB#530) y
 * {@code DELETE /api/customer/alerts/{id}} la elimina (AB#532). Recibe la petición y delega en los puertos de entrada; el cliente sale siempre de la sesión. /api/customer/** solo lo usa un CLIENTE
 * (SecurityConfig): sin sesión 401 y con otro rol 403 ACCESS_DENIED. Una alerta ajena o inexistente, 404
 * ALERT_NOT_FOUND.
 */
@RestController
@RequestMapping("/api/customer/alerts")
public class AlertasController {

    private final ConsultaAlertasUseCase consultaAlertas;
    private final GestionAlertasUseCase gestionAlertas;

    public AlertasController(ConsultaAlertasUseCase consultaAlertas, GestionAlertasUseCase gestionAlertas) {
        this.consultaAlertas = consultaAlertas;
        this.gestionAlertas = gestionAlertas;
    }

    // La página empieza en 1 en la API y en 0 en el caso de uso. Los rangos válidos los comprueba el servicio:
    // una página o un tamaño fuera de rango acaba en 400 VALIDATION_ERROR (ManejadorGlobalErrores).
    @GetMapping
    public AlertasResponse consultar(@RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "10") int size, Authentication autenticado) {
        return AlertasResponse.de(consultaAlertas.consultar(autenticado.getName(), page - 1, size));
    }

    @PatchMapping("/read")
    public AlertasLeidasResponse marcarTodasComoLeidas(Authentication autenticado) {
        return AlertasLeidasResponse.de(gestionAlertas.marcarTodasComoLeidas(autenticado.getName()));
    }

    @PatchMapping("/{id}/read")
    public AlertaLeidaResponse marcarComoLeida(@PathVariable String id, Authentication autenticado) {
        return AlertaLeidaResponse.de(gestionAlertas.marcarComoLeida(autenticado.getName(), id));
    }

    @DeleteMapping("/{id}")
    public AlertaEliminadaResponse eliminar(@PathVariable String id, Authentication autenticado) {
        gestionAlertas.eliminar(autenticado.getName(), id);
        return AlertaEliminadaResponse.exito();
    }
}
