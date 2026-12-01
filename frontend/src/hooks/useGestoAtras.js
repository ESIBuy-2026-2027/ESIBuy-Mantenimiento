import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

// Lo que hay que recorrer hacia la derecha para ir atrás, y cuánto puede desviarse el dedo en vertical.
export const DISTANCIA_MINIMA = 80
const DURACION_MAXIMA_MS = 800
// El borde izquierdo es del sistema: iOS (Safari) y Android (navegación por gestos) ya van atrás desde ahí. Si el gesto
// empieza en esa franja se deja al sistema, para no retroceder dos veces.
export const BORDE_DEL_SISTEMA = 24

// Donde deslizar tiene otro sentido: campos, deslizadores, carruseles, menús, diálogos y cajones abiertos, y lo que se
// marque a mano con data-sin-gesto-atras (p. ej. la banda animada de la portada).
const EXCLUIDOS = [
  'input',
  'textarea',
  'select',
  '[contenteditable="true"]',
  '[role="slider"]',
  '[role="dialog"]',
  '[role="alertdialog"]',
  '[role="menu"]',
  '[role="listbox"]',
  '[data-sin-gesto-atras]',
].join(',')

// Un carrusel o una fila que se desplaza en horizontal: el gesto es suyo
function tieneScrollHorizontal(elemento) {
  for (let actual = elemento; actual && actual !== document.body; actual = actual.parentElement) {
    if (actual.scrollWidth > actual.clientWidth + 1 && /(auto|scroll)/.test(getComputedStyle(actual).overflowX)) {
      return true
    }
  }
  return false
}

function admiteGesto(objetivo, x) {
  if (x < BORDE_DEL_SISTEMA) return false
  if (!(objetivo instanceof Element)) return true
  if (objetivo.closest(EXCLUIDOS)) return false
  // Con un diálogo o un cajón modal abierto, el gesto no debe cambiar la página de detrás
  if (document.querySelector('[role="dialog"][aria-modal="true"], [role="alertdialog"]')) return false
  return !tieneScrollHorizontal(objetivo)
}

// El router del navegador numera las entradas de ESIBuy en history.state.idx (la primera es la 0; iniciar sesión la
// sustituye, sin añadir otra). Sin ese número (router en memoria), la primera entrada es la de clave «default».
function hayPantallaAnterior(key) {
  const idx = window.history.state?.idx
  return typeof idx === 'number' ? idx > 0 : key !== 'default'
}

// Deslizar de izquierda a derecha va a la pantalla anterior, como el botón atrás del navegador (navigate(-1)): pasa por
// el aviso de cambios sin guardar (useBlocker) y, si no hay pantalla anterior dentro de ESIBuy, no hace nada para no
// sacar a nadie de la aplicación. Solo escucha mientras `activo` (el cliente en el móvil).
export function useGestoAtras(activo) {
  const navigate = useNavigate()
  const { key } = useLocation()
  const hayAnterior = hayPantallaAnterior(key)

  useEffect(() => {
    if (!activo || !hayAnterior) return undefined
    let inicio = null

    const alEmpezar = (evento) => {
      const [dedo] = evento.touches
      inicio = evento.touches.length === 1 && admiteGesto(evento.target, dedo.clientX)
        ? { x: dedo.clientX, y: dedo.clientY, t: Date.now() }
        : null
    }

    const alTerminar = (evento) => {
      if (!inicio) return
      const [dedo] = evento.changedTouches
      const dx = dedo.clientX - inicio.x
      const dy = Math.abs(dedo.clientY - inicio.y)
      const rapido = Date.now() - inicio.t <= DURACION_MAXIMA_MS
      inicio = null
      if (rapido && dx >= DISTANCIA_MINIMA && dx > dy * 2) {
        navigate(-1)
      }
    }

    const alCancelar = () => {
      inicio = null
    }

    document.addEventListener('touchstart', alEmpezar, { passive: true })
    document.addEventListener('touchend', alTerminar, { passive: true })
    document.addEventListener('touchcancel', alCancelar, { passive: true })
    return () => {
      document.removeEventListener('touchstart', alEmpezar)
      document.removeEventListener('touchend', alTerminar)
      document.removeEventListener('touchcancel', alCancelar)
    }
  }, [activo, hayAnterior, navigate])
}
