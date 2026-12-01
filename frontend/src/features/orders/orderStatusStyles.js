import { makeStyles, mergeClasses, tokens } from '@fluentui/react-components'
import { COLORES_ESTADO } from './orderStatus'

const ESTADOS = Object.keys(COLORES_ESTADO)

// Badge de un estado: fondo, borde y texto de su color
const badges = Object.fromEntries(
  ESTADOS.map((estado) => {
    const { fondo, borde, texto } = COLORES_ESTADO[estado]
    return [`badge${estado}`, { backgroundColor: fondo, color: texto, border: `1px solid ${borde}` }]
  }),
)

// Franja de 4 px a la izquierda de una tarjeta de pedido
const franjasTarjeta = Object.fromEntries(
  ESTADOS.map((estado) => [
    `tarjeta${estado}`,
    { borderLeftWidth: '4px', borderLeftStyle: 'solid', borderLeftColor: COLORES_ESTADO[estado].borde },
  ]),
)

// La misma franja en la primera celda de una fila de tabla (el borde de una fila no se pinta en una tabla)
const franjasCelda = Object.fromEntries(
  ESTADOS.map((estado) => [`celda${estado}`, { boxShadow: `inset 4px 0 0 ${COLORES_ESTADO[estado].borde}` }]),
)

const useStyles = makeStyles({
  ...badges,
  ...franjasTarjeta,
  ...franjasCelda,
  // Un estado que el frontend aún no conoce se muestra en gris
  badgeDesconocido: {
    backgroundColor: tokens.colorNeutralBackground3,
    color: tokens.colorNeutralForeground2,
    border: `1px solid ${tokens.colorNeutralStroke1}`,
  },
  tarjetaDesconocido: {
    borderLeftWidth: '4px',
    borderLeftStyle: 'solid',
    borderLeftColor: tokens.colorNeutralStroke1,
  },
  celdaDesconocido: {
    boxShadow: `inset 4px 0 0 ${tokens.colorNeutralStroke1}`,
  },
  // En los listados el estado gana peso: más grueso y con el mismo ancho en todos los pedidos para que queden alineados
  destacado: {
    fontWeight: tokens.fontWeightSemibold,
    minWidth: '112px',
  },
})

// Clases del color de cada estado del pedido: el badge, la franja de una tarjeta y la de la primera celda de una fila.
// Con destacado, el badge lleva además el peso y el ancho de los listados.
export function useOrderStatusStyles() {
  const styles = useStyles()
  const clase = (prefijo, estado) => styles[`${prefijo}${estado}`] ?? styles[`${prefijo}Desconocido`]
  return {
    badge: (estado, { destacado = false } = {}) =>
      mergeClasses(clase('badge', estado), destacado && styles.destacado),
    franjaTarjeta: (estado) => clase('tarjeta', estado),
    franjaCelda: (estado) => clase('celda', estado),
  }
}
