import { useSyncExternalStore } from 'react'

// Ancho de móvil de la aplicación: el mismo corte que la cabecera y las páginas (pageStyles).
export const CONSULTA_MOVIL = '(max-width: 767px)'

// jsdom y algunos navegadores antiguos no tienen matchMedia: entonces se trata como escritorio.
const hayMatchMedia = () => typeof window !== 'undefined' && typeof window.matchMedia === 'function'

function suscribir(avisar) {
  if (!hayMatchMedia()) return () => {}
  const consulta = window.matchMedia(CONSULTA_MOVIL)
  consulta.addEventListener('change', avisar)
  return () => consulta.removeEventListener('change', avisar)
}

const esMovilAhora = () => hayMatchMedia() && window.matchMedia(CONSULTA_MOVIL).matches

// Dice si la pantalla tiene ancho de móvil y se actualiza al girar el teléfono o cambiar el tamaño de la ventana.
// Solo para lo que no se puede resolver con una media query (mostrar otro componente o activar un gesto).
export function useEsMovil() {
  return useSyncExternalStore(suscribir, esMovilAhora, () => false)
}
