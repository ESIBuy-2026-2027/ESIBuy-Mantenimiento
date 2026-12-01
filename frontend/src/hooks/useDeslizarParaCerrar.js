import { useRef, useState } from 'react'

// Lo que hay que arrastrar una notificación para descartarla: hacia un lado o hacia arriba, como en el teléfono. Hacia
// arriba basta poco: está pegada al borde de la pantalla y el dedo no puede subir mucho más.
export const DISTANCIA_LATERAL = 80
export const DISTANCIA_ARRIBA = 24

const SIN_GESTO = { handlers: {}, style: undefined, descartada: false }

// Cerrar una notificación flotante deslizándola (solo en el móvil, `activo`). Mientras se arrastra sigue al dedo; al
// soltar, si se ha llevado lo bastante lejos sale de la pantalla y avisa con `alDescartar`; si no, vuelve a su sitio.
// Un toque sin arrastrar no hace nada, para poder pulsar sus botones. Lleva data-sin-gesto-atras para que arrastrarla
// a la derecha no se confunda con volver atrás (useGestoAtras).
export function useDeslizarParaCerrar(activo, alDescartar) {
  const inicio = useRef(null)
  const [arrastre, setArrastre] = useState(null)
  const [salida, setSalida] = useState(null)

  if (!activo) return SIN_GESTO

  const desplazamiento = (evento) => {
    const [dedo] = evento.touches.length ? evento.touches : evento.changedTouches
    const dx = dedo.clientX - inicio.current.x
    const dy = dedo.clientY - inicio.current.y
    // Hacia los lados, o solo hacia arriba
    return Math.abs(dx) >= Math.abs(dy) ? { x: dx, y: 0 } : { x: 0, y: Math.min(0, dy) }
  }

  const handlers = {
    'data-sin-gesto-atras': '',
    onTouchStart: (evento) => {
      if (salida) return
      const [dedo] = evento.touches
      inicio.current = { x: dedo.clientX, y: dedo.clientY }
    },
    onTouchMove: (evento) => {
      if (inicio.current) setArrastre(desplazamiento(evento))
    },
    onTouchEnd: (evento) => {
      if (!inicio.current) return
      const { x, y } = desplazamiento(evento)
      inicio.current = null
      setArrastre(null)
      if (Math.abs(x) >= DISTANCIA_LATERAL || y <= -DISTANCIA_ARRIBA) {
        setSalida(x === 0 ? { x: 0, y: '-150%' } : { x: x > 0 ? '120%' : '-120%', y: 0 })
        alDescartar()
      }
    },
    onTouchCancel: () => {
      inicio.current = null
      setArrastre(null)
    },
  }

  // touchAction: el arrastre es de la notificación, no mueve la página de debajo
  let style = { touchAction: 'none', transition: 'transform 150ms ease-out, opacity 150ms ease-out' }
  if (salida) {
    style = {
      ...style,
      transform: `translate(${salida.x}, ${salida.y})`,
      opacity: 0,
      pointerEvents: 'none',
      transition: 'transform 200ms ease-in, opacity 200ms ease-in',
    }
  } else if (arrastre) {
    style = {
      ...style,
      transform: `translate(${arrastre.x}px, ${arrastre.y}px)`,
      opacity: Math.max(0.3, 1 - Math.abs(arrastre.x || arrastre.y) / 300),
      transition: 'none',
    }
  }

  return { handlers, style, descartada: Boolean(salida) }
}
