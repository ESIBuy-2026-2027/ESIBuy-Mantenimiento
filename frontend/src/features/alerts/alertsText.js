// Cuántas alertas sin leer tiene el cliente (AB#529), para el aviso al iniciar sesión y el indicador de la cabecera
export const textoSinLeer = (sinLeer) =>
  sinLeer === 1 ? 'Tienes 1 alerta sin leer' : `Tienes ${sinLeer} alertas sin leer`

const MINUTO = 60 * 1000
const HORA = 60 * MINUTO
const DIA = 24 * HORA
const SEMANA = 7 * DIA

// Cuándo llegó una alerta, corto, para el desplegable de la campanita (AB#530): «Ahora», «Hace 5 min», «Hace 2 h»,
// «Ayer», «Hace 3 días» y, pasada una semana, la fecha
export function haceCuanto(fecha, ahora = new Date()) {
  const momento = new Date(fecha)
  const pasado = ahora.getTime() - momento.getTime()
  if (pasado < MINUTO) return 'Ahora'
  if (pasado < HORA) return `Hace ${Math.floor(pasado / MINUTO)} min`
  if (pasado < DIA) return `Hace ${Math.floor(pasado / HORA)} h`
  if (pasado < 2 * DIA) return 'Ayer'
  if (pasado < SEMANA) return `Hace ${Math.floor(pasado / DIA)} días`
  return momento.toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' })
}
