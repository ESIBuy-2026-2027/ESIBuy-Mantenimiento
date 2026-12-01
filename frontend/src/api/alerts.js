import { request } from './client'

// Alertas del cliente en sesión (AB#529), en el backend bajo /api/customer/alerts (módulo alertas). No se envían por
// correo: se guardan y el cliente las ve en su cuenta. Responde
// { mensaje, alertas: [{ id, tipo, fecha, leida, producto: { id, nombre, imagen, precioAnterior, precioNuevo,
// precioActual }, categoria }] }, de la más reciente a la más antigua. `tipo` es BAJADA_PRECIO, DISPONIBILIDAD o
// PRODUCTO_NUEVO (AB#530); el producto es como era en ese momento (la imagen, vacía si no tenía) y los precios anterior
// y nuevo solo los lleva una bajada de precio. Una de producto nuevo lleva además, leídos al consultar, el precio que
// paga hoy el cliente (`precioActual`, null si ya no está disponible) y su `categoria` ({ id, nombre }, null si ya no
// está activa); en las demás, los dos son null. 401 sin sesión y 403 (`code: ACCESS_DENIED`) con otro rol.
// Paginada, por si un cliente acumula muchas: `page` empieza en 1 y `size` va de 1 a 50 (fuera de rango, 400
// `code: VALIDATION_ERROR`). La respuesta añade `page`, `size`, `totalItems`, `totalPages` (0 sin alertas) y `sinLeer`,
// las sin leer de todas las páginas.
export const TAMANO_PAGINA_ALERTAS = 10

export function getAlerts({ page = 1, size = TAMANO_PAGINA_ALERTAS } = {}) {
  return request(`/api/customer/alerts?page=${page}&size=${size}`)
}

// Un backend anterior a la paginación (frontend y backend se despliegan por separado) devuelve todas las alertas sin
// los datos de paginación: se completan como si fueran una sola página, con las sin leer contadas en la lista.
export function completarPaginacion(respuesta) {
  if (respuesta.totalItems !== undefined) return respuesta
  const total = respuesta.alertas.length
  return {
    ...respuesta,
    page: 1,
    size: Math.max(total, 1),
    totalItems: total,
    totalPages: total > 0 ? 1 : 0,
    sinLeer: respuesta.alertas.filter((alerta) => !alerta.leida).length,
  }
}

// Marca como leída una alerta del cliente en sesión (AB#531): sigue en su lista, pero deja de ser nueva. Responde
// { mensaje, alerta } con la alerta ya leída (si ya lo estaba, igual). 404 (`code: ALERT_NOT_FOUND`) si no existe o es
// de otro cliente, 401 sin sesión y 403 (`code: ACCESS_DENIED`) con otro rol.
export function markAlertAsRead(id) {
  return request(`/api/customer/alerts/${encodeURIComponent(id)}/read`, { method: 'PATCH' })
}

// Marca como leídas todas las alertas sin leer del cliente en sesión (AB#530, desde la campanita o «Mis alertas»).
// Responde { mensaje, marcadas } con cuántas ha marcado (0 si no había ninguna). 401 sin sesión y 403
// (`code: ACCESS_DENIED`) con otro rol.
export function markAllAlertsAsRead() {
  return request('/api/customer/alerts/read', { method: 'PATCH' })
}

// Elimina una alerta del cliente en sesión (AB#532): desaparece de su lista, leída o no. Responde { mensaje }. 404
// (`code: ALERT_NOT_FOUND`) si no existe o es de otro cliente, 401 sin sesión y 403 (`code: ACCESS_DENIED`) con otro rol.
export function deleteAlert(id) {
  return request(`/api/customer/alerts/${encodeURIComponent(id)}`, { method: 'DELETE' })
}
