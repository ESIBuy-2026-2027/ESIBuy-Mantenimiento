import { useEffect, useRef } from 'react'

const EVENTO = 'esibuy:desplegable-abierto'

// Solo un desplegable de la cabecera abierto a la vez (carrito y campanita, AB#530): al abrirse uno lo anuncia y los
// demás que estén abiertos se cierran. `cerrar` puede cambiar en cada render: se usa siempre el último.
export function useDesplegableUnico(id, abierto, cerrar) {
  const cerrarActual = useRef(cerrar)

  useEffect(() => {
    cerrarActual.current = cerrar
  })

  useEffect(() => {
    if (!abierto) return undefined
    globalThis.dispatchEvent(new CustomEvent(EVENTO, { detail: id }))
    const alAbrirseOtro = (evento) => {
      if (evento.detail !== id) cerrarActual.current()
    }
    globalThis.addEventListener(EVENTO, alAbrirseOtro)
    return () => globalThis.removeEventListener(EVENTO, alAbrirseOtro)
  }, [abierto, id])
}
