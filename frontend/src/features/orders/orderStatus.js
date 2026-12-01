// Estados de un pedido (HU11), con los mismos valores que el backend (EstadoPedido).
// Los pasos del seguimiento del envío, en el orden en que avanza un pedido. Un pedido PAGADO ya está en preparación,
// así que comparte el primer paso.
// CANCELADO no es un paso del envío.
export const PASOS_DEL_ENVIO = ['PREPARANDO', 'ENVIADO', 'ENTREGADO']

const ETIQUETAS_PASOS = {
  PREPARANDO: 'Preparación',
  ENVIADO: 'Enviado',
  ENTREGADO: 'Entregado',
}

export const etiquetaDelPaso = (paso) => ETIQUETAS_PASOS[paso] ?? paso

// Paso en el que está cada estado del pedido; un estado que no es un paso del envío no está aquí
const PASO_DEL_ESTADO = {
  PAGADO: 'PREPARANDO',
  PREPARANDO: 'PREPARANDO',
  ENVIADO: 'ENVIADO',
  ENTREGADO: 'ENTREGADO',
}

// Posición del estado en los pasos del seguimiento, o -1 si no es un paso (CANCELADO o un estado que el frontend aún no conoce)
export const indiceDelPaso = (estado) => PASOS_DEL_ENVIO.indexOf(PASO_DEL_ESTADO[estado])

// Fecha en la que el envío llegó a ese paso, si el histórico la tiene. La preparación empieza cuando se paga el pedido.
export const fechaDelPaso = (paso, historial) => {
  const estados = paso === 'PREPARANDO' ? ['PREPARANDO', 'PAGADO'] : [paso]
  return historial.find((cambio) => estados.includes(cambio.estado))?.fecha ?? null
}

// Solo se confirma la recepción de un envío que ya ha salido; el backend lo exige igualmente (Pedido.confirmarEntrega)
export const puedeConfirmarEntrega = (estado) => estado === 'ENVIADO'

export const CANCELADO = 'CANCELADO'

// HU12: solo se cancela un pedido que aún no se ha enviado, la misma regla que el backend (Pedido.cancelar)
export const esCancelable = (estado) => estado === 'PAGADO' || estado === 'PREPARANDO'

const ETIQUETAS = {
  PAGADO: 'Pagado',
  PREPARANDO: 'Preparando',
  ENVIADO: 'Enviado',
  ENTREGADO: 'Entregado',
  [CANCELADO]: 'Cancelado',
}

// Si el backend añade un estado que el frontend aún no conoce, se muestra su valor tal cual
export const etiquetaDeEstado = (estado) => ETIQUETAS[estado] ?? estado

// Color de cada estado, el mismo en las tarjetas de la gestión de pedidos, en los listados y en el detalle,
// para distinguir los pedidos de un vistazo. El texto va en un tono más oscuro que el fondo para que se lea bien.
export const COLORES_ESTADO = {
  PAGADO: { fondo: '#EFF6FF', fondoHover: '#DBEAFE', borde: '#93C5FD', texto: '#1D4ED8' },
  PREPARANDO: { fondo: '#FFFBEB', fondoHover: '#FEF3C7', borde: '#FCD34D', texto: '#92400E' },
  ENVIADO: { fondo: '#FFF7ED', fondoHover: '#FFEDD5', borde: '#FDBA74', texto: '#C2410C' },
  ENTREGADO: { fondo: '#F0FDF4', fondoHover: '#DCFCE7', borde: '#86EFAC', texto: '#15803D' },
  [CANCELADO]: { fondo: '#FEF2F2', fondoHover: '#FEE2E2', borde: '#FCA5A5', texto: '#B91C1C' },
}
