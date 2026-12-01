import PropTypes from 'prop-types'
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Button,
  MessageBar,
  MessageBarActions,
  MessageBarBody,
  Spinner,
  Text,
  Title1,
  makeStyles,
  mergeClasses,
  tokens,
} from '@fluentui/react-components'
import {
  Alert24Regular,
  ArrowRight16Regular,
  ArrowTrendingDown16Filled,
  ArrowUndo16Regular,
  BoxCheckmark16Filled,
  Checkmark16Filled,
  Checkmark16Regular,
  CheckmarkCircle20Regular,
  CheckmarkCircle24Filled,
  Delete16Filled,
  Delete16Regular,
  ErrorCircle16Filled,
  ErrorCircle24Filled,
  Sparkle16Filled,
} from '@fluentui/react-icons'
import { Link, useLocation } from 'react-router-dom'
import {
  TAMANO_PAGINA_ALERTAS,
  completarPaginacion,
  deleteAlert,
  getAlerts,
  markAlertAsRead,
  markAllAlertsAsRead,
} from '../api/alerts'
import EmptyState from '../components/EmptyState'
import LinkButton from '../components/LinkButton'
import Pagination from '../components/Pagination'
import { usePageStyles } from '../components/pageStyles'
import { textoSinLeer } from '../features/alerts/alertsText'
import { useAlerts } from '../features/alerts/useAlerts'
import { useApiQuery } from '../hooks/useApiQuery'
import { useDeslizarParaCerrar } from '../hooks/useDeslizarParaCerrar'
import { useEsMovil } from '../hooks/useEsMovil'
import { PATHS, getCatalogCategoryPath, getProductDetailPath } from '../routes/paths'
import { formatDateTime, formatPrice, resolveImageUrl } from '../utils/format'
import {
  MORADO,
  MORADO_TEXTO,
  NARANJA,
  ROJO,
  SIN_IMAGEN,
  VERDE,
  esBajadaConPrecios,
  porcentajeRebaja,
} from '../features/alerts/alertPresentation'

// Avisos flotantes en el móvil: arriba, compactos y descartables deslizándolos (useDeslizarParaCerrar)
const MOVIL_AVISOS = '@media (max-width: 767px)'
// Lo que tarda un aviso en salir de la pantalla al descartarlo deslizándolo
const SALIDA_MS = 200

const useStyles = makeStyles({
  list: {
    listStyle: 'none',
    margin: 0,
    padding: 0,
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalL,
  },
  card: {
    position: 'relative',
    display: 'grid',
    gridTemplateColumns: '112px 1fr auto',
    alignItems: 'center',
    columnGap: tokens.spacingHorizontalL,
    padding: tokens.spacingHorizontalM,
    overflow: 'hidden',
    backgroundColor: tokens.colorNeutralBackground1,
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    borderLeftWidth: '6px',
    borderRadius: '16px',
    boxShadow: '0 2px 8px rgba(16, 24, 40, 0.06)',
    transitionProperty: 'transform, box-shadow',
    transitionDuration: tokens.durationNormal,
    ':hover': {
      transform: 'translateY(-2px)',
      boxShadow: '0 10px 24px rgba(16, 24, 40, 0.12)',
    },
    '@media (prefers-reduced-motion: reduce)': {
      transitionDuration: '0.01ms',
      ':hover': { transform: 'none' },
    },
    // En el móvil la llamada a la acción baja bajo el texto
    '@media (max-width: 600px)': {
      gridTemplateColumns: '88px 1fr',
      rowGap: tokens.spacingVerticalM,
    },
  },
  bajada: {
    borderLeftColor: ROJO,
    backgroundImage: 'linear-gradient(100deg, #FEF3F2 0%, #FFFFFF 45%)',
  },
  disponible: {
    borderLeftColor: VERDE,
    backgroundImage: 'linear-gradient(100deg, #ECFDF3 0%, #FFFFFF 45%)',
  },
  novedad: {
    borderLeftColor: MORADO,
    backgroundImage: 'linear-gradient(100deg, #F4F3FF 0%, #FFFFFF 45%)',
  },
  // Una alerta leída (AB#531) sigue en la lista, pero pierde el color: franja gris, sin degradado y con la foto
  // atenuada. El texto conserva su contraste.
  leida: {
    borderLeftColor: tokens.colorNeutralStroke1,
    backgroundImage: 'none',
    backgroundColor: tokens.colorNeutralBackground2,
    boxShadow: 'none',
  },
  mediaLeida: {
    opacity: 0.7,
    filter: 'grayscale(60%)',
  },
  tags: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: tokens.spacingHorizontalS,
  },
  // Etiqueta «Nueva» de las alertas sin leer (AB#531)
  newBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '5px',
    padding: '2px 9px',
    borderRadius: tokens.borderRadiusCircular,
    border: `1.5px solid ${NARANJA}`,
    color: NARANJA,
    backgroundColor: '#FFF6ED',
    fontWeight: tokens.fontWeightBold,
    fontSize: tokens.fontSizeBase200,
    letterSpacing: '0.04em',
    textTransform: 'uppercase',
  },
  newDot: {
    width: '7px',
    height: '7px',
    borderRadius: tokens.borderRadiusCircular,
    backgroundColor: NARANJA,
  },
  markButton: {
    borderRadius: tokens.borderRadiusCircular,
    color: '#93370D',
    backgroundColor: '#FFFFFF',
    border: '1px solid #F4D1B3',
    ':hover': { color: '#7A2E0E', backgroundColor: '#FFF1E3', border: '1px solid #EFAE79' },
    ':hover:active': { color: '#7A2E0E', backgroundColor: '#FCE4CC' },
    '@media (max-width: 600px)': { gridColumn: '1 / -1' },
  },
  unreadCount: {
    color: NARANJA,
    fontWeight: tokens.fontWeightSemibold,
  },
  // Oculto a la vista, pero no a los lectores de pantalla
  srOnly: {
    position: 'absolute',
    width: '1px',
    height: '1px',
    margin: '-1px',
    padding: 0,
    overflow: 'hidden',
    clip: 'rect(0 0 0 0)',
    whiteSpace: 'nowrap',
    border: 0,
  },
  media: {
    position: 'relative',
    width: '112px',
    height: '112px',
    borderRadius: '12px',
    overflow: 'hidden',
    backgroundColor: tokens.colorNeutralBackground3,
    '@media (max-width: 600px)': { width: '88px', height: '88px' },
  },
  image: {
    display: 'block',
    width: '100%',
    height: '100%',
    objectFit: 'cover',
  },
  placeholder: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    height: '100%',
  },
  placeholderImage: {
    width: '32px',
    height: '32px',
  },
  // El porcentaje de rebaja, como una pegatina sobre la foto
  discount: {
    position: 'absolute',
    top: '6px',
    left: '6px',
    padding: '2px 8px',
    borderRadius: tokens.borderRadiusCircular,
    backgroundColor: ROJO,
    color: '#FFFFFF',
    fontWeight: tokens.fontWeightBold,
    fontSize: tokens.fontSizeBase200,
    boxShadow: '0 2px 6px rgba(217, 45, 32, 0.4)',
    transform: 'rotate(-6deg)',
  },
  text: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: tokens.spacingVerticalXS,
    minWidth: 0,
  },
  chip: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    padding: '3px 10px',
    borderRadius: tokens.borderRadiusCircular,
    color: '#FFFFFF',
    fontWeight: tokens.fontWeightBold,
    fontSize: tokens.fontSizeBase200,
    letterSpacing: '0.02em',
  },
  chipBajada: { backgroundImage: `linear-gradient(90deg, ${ROJO}, #F97066)` },
  chipDisponible: { backgroundImage: `linear-gradient(90deg, ${VERDE}, #32D583)` },
  chipNovedad: { backgroundImage: `linear-gradient(90deg, ${MORADO}, #9B8AFB)` },
  name: {
    fontSize: tokens.fontSizeBase400,
    fontWeight: tokens.fontWeightSemibold,
    color: tokens.colorNeutralForeground1,
    textDecorationLine: 'none',
    overflowWrap: 'anywhere',
    ':hover': { color: tokens.colorBrandForeground1, textDecorationLine: 'underline' },
  },
  prices: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    columnGap: tokens.spacingHorizontalS,
  },
  newPrice: {
    color: ROJO,
    fontSize: tokens.fontSizeBase600,
    fontWeight: tokens.fontWeightBold,
    lineHeight: tokens.lineHeightBase600,
  },
  oldPrice: {
    color: tokens.colorNeutralForeground3,
  },
  savings: {
    color: VERDE,
    fontWeight: tokens.fontWeightSemibold,
  },
  stockMessage: {
    color: VERDE,
    fontWeight: tokens.fontWeightSemibold,
  },
  // Producto nuevo (AB#530): el precio de hoy en morado oscuro (contraste suficiente sobre blanco) y la categoría como
  // una pastilla que lleva al catálogo filtrado
  novedadPrice: {
    color: MORADO_TEXTO,
    fontSize: tokens.fontSizeBase600,
    fontWeight: tokens.fontWeightBold,
    lineHeight: tokens.lineHeightBase600,
  },
  novedadMessage: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: tokens.spacingHorizontalXS,
    rowGap: tokens.spacingVerticalXXS,
    color: MORADO_TEXTO,
    fontWeight: tokens.fontWeightSemibold,
  },
  categoryLink: {
    display: 'inline-flex',
    alignItems: 'center',
    columnGap: tokens.spacingHorizontalXXS,
    padding: `${tokens.spacingVerticalXXS} ${tokens.spacingHorizontalS}`,
    borderRadius: tokens.borderRadiusCircular,
    border: `1px solid #D9D6FE`,
    backgroundColor: '#F4F3FF',
    color: MORADO_TEXTO,
    fontWeight: tokens.fontWeightSemibold,
    textDecorationLine: 'none',
    ':hover': { backgroundColor: '#EBE9FE', textDecorationLine: 'underline' },
    ':focus-visible': { outline: `2px solid ${MORADO_TEXTO}`, outlineOffset: '2px' },
  },
  unavailable: {
    color: tokens.colorNeutralForeground3,
    fontWeight: tokens.fontWeightSemibold,
  },
  date: {
    justifySelf: 'end',
    color: tokens.colorNeutralForeground3,
    '@media (max-width: 600px)': { gridColumn: '1 / -1', justifySelf: 'start' },
  },
  // Columna de acciones (AB#532): todos los botones con el mismo ancho, alto y borde, y su contenido centrado. En el
  // móvil, dos columnas iguales: «Marcar como leída» ocupa la fila entera y debajo van «Ver producto» y «Eliminar»
  aside: {
    display: 'grid',
    gridTemplateColumns: '184px',
    rowGap: tokens.spacingVerticalS,
    '& .fui-Button': {
      width: '100%',
      minHeight: '34px',
      justifyContent: 'center',
      whiteSpace: 'nowrap',
    },
    '@media (max-width: 600px)': {
      gridColumn: '1 / -1',
      gridTemplateColumns: '1fr 1fr',
      columnGap: tokens.spacingHorizontalS,
    },
    // En el móvil, 44 px de alto para el dedo
    [MOVIL_AVISOS]: {
      '& .fui-Button': { minHeight: '44px' },
    },
  },
  cta: {
    color: '#FFFFFF',
    backgroundColor: '#B54708',
    borderRadius: tokens.borderRadiusCircular,
    // Borde del mismo color: mide lo mismo que los botones con borde de al lado
    border: '1px solid #B54708',
    ':hover': { color: '#FFFFFF', backgroundColor: '#93370D', border: '1px solid #93370D' },
    ':hover:active': { color: '#FFFFFF', backgroundColor: '#7A2E0E', border: '1px solid #7A2E0E' },
  },
  // «Eliminar» de cada alerta (AB#532): píldora roja que se rellena al pasar por encima, con la papelera inclinándose
  deleteButton: {
    borderRadius: tokens.borderRadiusCircular,
    color: ROJO,
    backgroundColor: '#FFFFFF',
    border: '1px solid #FDA29B',
    fontWeight: tokens.fontWeightSemibold,
    transitionProperty: 'background-color, color, box-shadow',
    transitionDuration: tokens.durationNormal,
    '& .fui-Button__icon': {
      color: 'inherit',
      transitionProperty: 'transform',
      transitionDuration: tokens.durationNormal,
    },
    ':hover': {
      color: '#FFFFFF',
      backgroundColor: ROJO,
      border: `1px solid ${ROJO}`,
      boxShadow: '0 6px 16px rgba(217, 45, 32, 0.3)',
    },
    ':hover .fui-Button__icon': { color: 'inherit', transform: 'rotate(-14deg) scale(1.15)' },
    ':hover:active': { color: '#FFFFFF', backgroundColor: '#B42318', border: '1px solid #B42318' },
    ':disabled': { boxShadow: 'none' },
    '@media (prefers-reduced-motion: reduce)': {
      ':hover .fui-Button__icon': { transform: 'none' },
    },
  },
  // Avisos flotantes (al eliminar, AB#532, y al marcar como leídas, AB#530), con la estética de la notificación al
  // iniciar sesión: abajo a la derecha, por encima de la página y apilados si coinciden; en el móvil, arriba
  toastStack: {
    position: 'fixed',
    right: '24px',
    bottom: '24px',
    zIndex: 1250,
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalM,
    width: 'min(380px, calc(100vw - 24px))',
    // En el móvil, arriba y compactos, como las notificaciones del teléfono; se descartan deslizándolos
    [MOVIL_AVISOS]: {
      top: 'calc(8px + env(safe-area-inset-top, 0px))',
      right: '8px',
      bottom: 'auto',
      left: '8px',
      width: 'auto',
      gap: tokens.spacingVerticalS,
    },
  },
  toast: {
    boxSizing: 'border-box',
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
    borderRadius: '20px',
    boxShadow: '0 20px 48px rgba(16, 24, 40, 0.24), 0 4px 12px rgba(16, 24, 40, 0.1)',
    animationName: {
      from: { opacity: 0, transform: 'translateY(32px) scale(0.96)' },
      to: { opacity: 1, transform: 'translateY(0) scale(1)' },
    },
    animationDuration: '450ms',
    animationTimingFunction: 'cubic-bezier(0.2, 0.9, 0.3, 1.2)',
    '@media (prefers-reduced-motion: reduce)': { animationName: 'none' },
    [MOVIL_AVISOS]: {
      borderRadius: '16px',
      animationName: {
        from: { opacity: 0, transform: 'translateY(-24px)' },
        to: { opacity: 1, transform: 'translateY(0)' },
      },
      animationDuration: '300ms',
      animationTimingFunction: 'cubic-bezier(0.2, 0.9, 0.3, 1)',
    },
  },
  toastBody: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalL,
    padding: `${tokens.spacingVerticalL} ${tokens.spacingHorizontalL}`,
    [MOVIL_AVISOS]: {
      gap: tokens.spacingHorizontalM,
      padding: `${tokens.spacingVerticalS} ${tokens.spacingHorizontalM}`,
    },
  },
  // La foto del producto, apagada, con una insignia que dice qué ha pasado
  toastMedia: {
    position: 'relative',
    flexShrink: 0,
    width: '56px',
    height: '56px',
    [MOVIL_AVISOS]: { width: '44px', height: '44px' },
  },
  toastImage: {
    display: 'block',
    width: '100%',
    height: '100%',
    objectFit: 'cover',
    borderRadius: '14px',
    backgroundColor: tokens.colorNeutralBackground3,
    filter: 'grayscale(70%)',
    opacity: 0.75,
  },
  toastPlaceholder: {
    boxSizing: 'border-box',
    padding: '14px',
    objectFit: 'contain',
  },
  toastBadge: {
    position: 'absolute',
    right: '-6px',
    bottom: '-6px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '26px',
    height: '26px',
    borderRadius: tokens.borderRadiusCircular,
    border: '2px solid #FFFFFF',
    color: '#FFFFFF',
    backgroundImage: `linear-gradient(135deg, ${ROJO}, #F97066)`,
    boxShadow: '0 4px 10px rgba(217, 45, 32, 0.35)',
    animationName: {
      '0%': { transform: 'scale(0) rotate(-30deg)' },
      '70%': { transform: 'scale(1.2) rotate(8deg)' },
      '100%': { transform: 'scale(1) rotate(0deg)' },
    },
    animationDuration: '500ms',
    animationTimingFunction: 'ease-out',
    '@media (prefers-reduced-motion: reduce)': { animationName: 'none' },
  },
  toastBadgeOk: {
    backgroundImage: `linear-gradient(135deg, ${VERDE}, #32D583)`,
    boxShadow: '0 4px 10px rgba(7, 148, 85, 0.35)',
  },
  // Al marcarla como leída (AB#530) la foto no se apaga: la alerta sigue en la lista
  toastImageViva: { filter: 'none', opacity: 1 },
  // Al marcar todas no hay una foto: un azulejo verde con el doble check
  toastTile: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    height: '100%',
    borderRadius: '14px',
    color: '#FFFFFF',
    backgroundImage: `linear-gradient(135deg, ${VERDE}, #32D583)`,
    boxShadow: '0 8px 18px rgba(7, 148, 85, 0.3)',
  },
  toastTileError: {
    backgroundImage: `linear-gradient(135deg, ${ROJO}, #F97066)`,
    boxShadow: '0 8px 18px rgba(217, 45, 32, 0.3)',
  },
  toastTimerError: { backgroundImage: `linear-gradient(90deg, ${ROJO}, #F97066)` },
  // «Marcar todas como leídas» junto al título: píldora con borde, como las acciones de cada alerta
  markAllButton: {
    alignSelf: 'flex-start',
    flexShrink: 0,
    borderRadius: tokens.borderRadiusCircular,
    border: `1px solid ${tokens.colorNeutralStroke1}`,
    fontWeight: tokens.fontWeightSemibold,
    boxShadow: '0 1px 2px rgba(16, 24, 40, 0.06)',
    '& .fui-Button__icon': { color: VERDE },
    ':hover': { border: `1px solid ${VERDE}`, color: VERDE, backgroundColor: '#ECFDF3' },
  },
  // La alerta elegida en la campanita (AB#530): un halo de su color que late un par de veces
  destacada: {
    outline: `2px solid ${NARANJA}`,
    outlineOffset: '3px',
    animationName: {
      '0%': { boxShadow: '0 0 0 0 rgba(181, 71, 8, 0.45)' },
      '70%': { boxShadow: '0 0 0 14px rgba(181, 71, 8, 0)' },
      '100%': { boxShadow: '0 0 0 0 rgba(181, 71, 8, 0)' },
    },
    animationDuration: '1200ms',
    animationIterationCount: 2,
    '@media (prefers-reduced-motion: reduce)': { animationName: 'none' },
  },
  toastText: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
    flexGrow: 1,
    minWidth: 0,
  },
  toastTitle: {
    color: tokens.colorNeutralForeground1,
    fontSize: tokens.fontSizeBase400,
    fontWeight: tokens.fontWeightBold,
    [MOVIL_AVISOS]: { fontSize: tokens.fontSizeBase300 },
  },
  toastProduct: {
    color: tokens.colorNeutralForeground3,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  // «Deshacer», con el color de la marca; la flecha gira al pasar por encima
  undoButton: {
    flexShrink: 0,
    [MOVIL_AVISOS]: { minHeight: '44px' },
    color: '#FFFFFF',
    backgroundColor: NARANJA,
    borderRadius: tokens.borderRadiusCircular,
    border: 'none',
    fontWeight: tokens.fontWeightSemibold,
    boxShadow: '0 6px 16px rgba(181, 71, 8, 0.3)',
    '& .fui-Button__icon': {
      color: 'inherit',
      transitionProperty: 'transform',
      transitionDuration: tokens.durationNormal,
    },
    ':hover': { color: '#FFFFFF', backgroundColor: '#93370D' },
    ':hover .fui-Button__icon': { color: 'inherit', transform: 'rotate(-40deg)' },
    ':hover:active': { color: '#FFFFFF', backgroundColor: '#7A2E0E' },
    '@media (prefers-reduced-motion: reduce)': {
      ':hover .fui-Button__icon': { transform: 'none' },
    },
  },
  // Barrita que se vacía mientras corre el tiempo; con el ratón encima o el foco dentro se para
  toastTimer: {
    height: '4px',
    transformOrigin: 'left center',
    backgroundImage: `linear-gradient(90deg, ${NARANJA}, #F79009)`,
    animationName: {
      from: { transform: 'scaleX(1)' },
      to: { transform: 'scaleX(0)' },
    },
    animationTimingFunction: 'linear',
    animationFillMode: 'forwards',
  },
  toastTimerOk: { backgroundImage: `linear-gradient(90deg, ${VERDE}, #32D583)` },
  toastTimerPaused: { animationPlayState: 'paused' },
})

// Cómo se presenta cada tipo de alerta. PRODUCTO_NUEVO es de AB#530 (categorías favoritas).
const TIPOS = {
  BAJADA_PRECIO: { etiqueta: '¡Bajada de precio!', icono: <ArrowTrendingDown16Filled />, tarjeta: 'bajada', chip: 'chipBajada' },
  DISPONIBILIDAD: { etiqueta: '¡De nuevo en stock!', icono: <BoxCheckmark16Filled />, tarjeta: 'disponible', chip: 'chipDisponible' },
  PRODUCTO_NUEVO: { etiqueta: '¡Novedad!', icono: <Sparkle16Filled />, tarjeta: 'novedad', chip: 'chipNovedad' },
}

// Lo propio de un producto nuevo de una categoría favorita (AB#530), leído al consultar para que esté al día: el
// precio que paga hoy el cliente (o que ya no está disponible) y la categoría, que lleva al catálogo filtrado por ella.
// Si la categoría ya no está activa, el backend no la envía y se dice sin nombrarla.
function Novedad({ alerta, styles }) {
  const { producto, categoria } = alerta
  return (
    <>
      {producto.precioActual == null ? (
        <Text size={200} className={styles.unavailable}>
          Ya no está disponible
        </Text>
      ) : (
        <span className={styles.novedadPrice}>{formatPrice(producto.precioActual)}</span>
      )}
      {categoria ? (
        <Text size={200} className={styles.novedadMessage}>
          Nuevo en
          <Link
            to={getCatalogCategoryPath(categoria.id)}
            className={styles.categoryLink}
            aria-label={`Ver más productos de ${categoria.nombre}`}
          >
            {categoria.nombre}
            <ArrowRight16Regular aria-hidden="true" />
          </Link>
        </Text>
      ) : (
        <Text size={200} className={styles.novedadMessage}>
          Nuevo en una de tus categorías favoritas
        </Text>
      )}
    </>
  )
}

Novedad.propTypes = {
  alerta: PropTypes.shape({
    producto: PropTypes.shape({ precioActual: PropTypes.number }).isRequired,
    categoria: PropTypes.shape({ id: PropTypes.string.isRequired, nombre: PropTypes.string.isRequired }),
  }).isRequired,
  styles: PropTypes.objectOf(PropTypes.string).isRequired,
}

// Una alerta como un cartel de tienda. Si es nueva (AB#531), conserva su color, lleva la etiqueta «Nueva» y el botón
// para marcarla como leída; si ya está leída, se queda en la lista sin color. Leída o no, «Eliminar» la quita (AB#532).
// `focoEliminar` lleva el foco a su «Eliminar»: al deshacer, o al eliminar la de al lado.
// `destacada` es la alerta elegida en la campanita (AB#530): se ve resaltada, en pantalla y con el foco en su nombre.
function AlertItem({ alerta, marcando, destacada, focoEliminar, onMarcarLeida, onEliminar }) {
  const styles = useStyles()
  const verProducto = useRef(null)
  const eliminar = useRef(null)
  const tarjeta = useRef(null)
  const nombre = useRef(null)

  useEffect(() => {
    if (focoEliminar) eliminar.current?.focus()
  }, [focoEliminar])

  useEffect(() => {
    if (!destacada) return
    tarjeta.current?.scrollIntoView?.({ block: 'center', behavior: 'smooth' })
    nombre.current?.focus({ preventScroll: true })
  }, [destacada])
  const tipo = TIPOS[alerta.tipo] ?? TIPOS.PRODUCTO_NUEVO
  const { producto, leida } = alerta
  const esBajada = esBajadaConPrecios(alerta)
  const detalle = getProductDetailPath(producto.id)

  // Al marcarla, el botón desaparece: el foco pasa a «Ver producto» de la misma alerta para no perderse
  const marcar = async () => {
    if (await onMarcarLeida(alerta)) verProducto.current?.focus()
  }

  return (
    <article
      ref={tarjeta}
      className={mergeClasses(styles.card, styles[tipo.tarjeta], leida && styles.leida, destacada && styles.destacada)}
      data-destacada={destacada ? 'true' : undefined}
    >
      <div className={mergeClasses(styles.media, leida && styles.mediaLeida)}>
        {producto.imagen ? (
          <img className={styles.image} src={resolveImageUrl(producto.imagen)} alt={producto.nombre} loading="lazy" />
        ) : (
          <span className={styles.placeholder}>
            <img className={styles.placeholderImage} src={SIN_IMAGEN} alt="Sin imagen" />
          </span>
        )}
        {esBajada && (
          <span className={styles.discount}>{`-${porcentajeRebaja(producto.precioAnterior, producto.precioNuevo)}%`}</span>
        )}
      </div>
      <div className={styles.text}>
        <span className={styles.tags}>
          {!leida && (
            <span className={styles.newBadge}>
              <span className={styles.newDot} aria-hidden="true" />
              <span>Nueva</span>
            </span>
          )}
          <span className={mergeClasses(styles.chip, styles[tipo.chip])}>
            <span aria-hidden="true">{tipo.icono}</span>
            {tipo.etiqueta}
          </span>
          {leida && <span className={styles.srOnly}>Leída</span>}
        </span>
        <Link ref={nombre} to={detalle} className={styles.name}>
          {producto.nombre}
        </Link>
        {esBajada && (
          <>
            <span className={styles.prices}>
              <span className={styles.newPrice}>{formatPrice(producto.precioNuevo)}</span>
              <Text className={styles.oldPrice}>
                Antes <del>{formatPrice(producto.precioAnterior)}</del>
              </Text>
            </span>
            <Text size={200} className={styles.savings}>
              {`Ahorras ${formatPrice(producto.precioAnterior - producto.precioNuevo)}`}
            </Text>
          </>
        )}
        {alerta.tipo === 'DISPONIBILIDAD' && (
          <Text size={200} className={styles.stockMessage}>
            Ya puedes comprarlo otra vez. ¡Que no se te escape!
          </Text>
        )}
        {alerta.tipo === 'PRODUCTO_NUEVO' && <Novedad alerta={alerta} styles={styles} />}
      </div>
      <div className={styles.aside}>
        <Text size={200} className={styles.date}>
          {formatDateTime(alerta.fecha)}
        </Text>
        {!leida && (
          <Button
            className={styles.markButton}
            icon={<Checkmark16Regular />}
            disabled={marcando}
            onClick={marcar}
            aria-label={`Marcar como leída la alerta de ${producto.nombre}`}
          >
            {marcando ? 'Marcando…' : 'Marcar como leída'}
          </Button>
        )}
        <LinkButton
          ref={verProducto}
          to={detalle}
          className={styles.cta}
          icon={<ArrowRight16Regular />}
          iconPosition="after"
          aria-label={`Ver ${producto.nombre}`}
        >
          Ver producto
        </LinkButton>
        <Button
          ref={eliminar}
          className={styles.deleteButton}
          icon={<Delete16Regular />}
          disabled={marcando}
          onClick={() => onEliminar(alerta)}
          aria-label={`Eliminar la alerta de ${producto.nombre}`}
        >
          Eliminar
        </Button>
      </div>
    </article>
  )
}

AlertItem.propTypes = {
  alerta: PropTypes.shape({
    tipo: PropTypes.string.isRequired,
    fecha: PropTypes.string.isRequired,
    leida: PropTypes.bool.isRequired,
    producto: PropTypes.shape({
      id: PropTypes.string.isRequired,
      nombre: PropTypes.string,
      imagen: PropTypes.string,
      precioAnterior: PropTypes.number,
      precioNuevo: PropTypes.number,
    }).isRequired,
  }).isRequired,
  marcando: PropTypes.bool.isRequired,
  destacada: PropTypes.bool,
  focoEliminar: PropTypes.object,
  onMarcarLeida: PropTypes.func.isRequired,
  onEliminar: PropTypes.func.isRequired,
}

// Barrita del aviso que se vacía en `duracion` ms y entonces llama a `onFin`. Con `pausada`, la cuenta y la barrita se
// paran y, al seguir, cuenta solo lo que quedaba (como la notificación al iniciar sesión).
function BarraDeTiempo({ duracion, pausada, onFin, className, testId = 'tiempo-eliminar' }) {
  const styles = useStyles()
  const restante = useRef(duracion)
  const fin = useRef(onFin)

  useEffect(() => {
    fin.current = onFin
  }, [onFin])

  useEffect(() => {
    if (pausada) return undefined
    const inicio = Date.now()
    const temporizador = setTimeout(() => fin.current(), restante.current)
    return () => {
      clearTimeout(temporizador)
      restante.current = Math.max(0, restante.current - (Date.now() - inicio))
    }
  }, [pausada])

  return (
    <div
      className={mergeClasses(styles.toastTimer, className, pausada && styles.toastTimerPaused)}
      style={{ animationDuration: `${duracion}ms` }}
      aria-hidden="true"
      data-testid={testId}
    />
  )
}

BarraDeTiempo.propTypes = {
  duracion: PropTypes.number.isRequired,
  pausada: PropTypes.bool.isRequired,
  onFin: PropTypes.func.isRequired,
  className: PropTypes.string,
  testId: PropTypes.string,
}

// Pausa de un aviso flotante: con el ratón encima o el foco dentro, para leerlo con calma
function usePausa() {
  const [encima, setEncima] = useState(false)
  const [enfocado, setEnfocado] = useState(false)
  const handlers = {
    onMouseEnter: () => setEncima(true),
    onMouseLeave: () => setEncima(false),
    onFocus: () => setEnfocado(true),
    onBlur: (evento) => {
      if (!evento.currentTarget.contains(evento.relatedTarget)) setEnfocado(false)
    },
  }
  return [encima || enfocado, handlers]
}

// Aviso flotante al marcar una alerta como leída o todas a la vez (AB#530), con la estética del de eliminar: la foto
// del producto con una insignia verde (o, si son todas, un azulejo con el doble check), el mensaje y la barrita que se
// vacía. Si algo falla, el mismo aviso en rojo. Se va solo; con el ratón encima o el foco dentro, la cuenta se para.
function AvisoAlerta({ aviso, onCerrar }) {
  const styles = useStyles()
  const [pausada, handlers] = usePausa()
  // En el móvil, deslizarlo lo cierra igual que cuando se acaba su tiempo
  const deslizar = useDeslizarParaCerrar(useEsMovil(), () => setTimeout(onCerrar, SALIDA_MS))
  const error = aviso.intent === 'error'
  const producto = aviso.alerta?.producto

  return (
    <article
      aria-label={aviso.texto}
      className={styles.toast}
      style={deslizar.style}
      {...handlers}
      {...deslizar.handlers}
    >
      <div className={styles.toastBody}>
        <span className={styles.toastMedia}>
          {producto ? (
            <>
              <img
                className={mergeClasses(
                  styles.toastImage,
                  !producto.imagen && styles.toastPlaceholder,
                  !error && styles.toastImageViva,
                )}
                src={producto.imagen ? resolveImageUrl(producto.imagen) : SIN_IMAGEN}
                alt=""
              />
              <span className={mergeClasses(styles.toastBadge, !error && styles.toastBadgeOk)} aria-hidden="true">
                {error ? <ErrorCircle16Filled /> : <Checkmark16Filled />}
              </span>
            </>
          ) : (
            <span className={mergeClasses(styles.toastTile, error && styles.toastTileError)} aria-hidden="true">
              {error ? <ErrorCircle24Filled /> : <CheckmarkCircle24Filled />}
            </span>
          )}
        </span>
        <span className={styles.toastText}>
          <Text className={styles.toastTitle}>{aviso.texto}</Text>
          {aviso.detalle && (
            <Text size={200} className={styles.toastProduct}>
              {aviso.detalle}
            </Text>
          )}
        </span>
      </div>
      <BarraDeTiempo
        duracion={PLAZO_AVISO_MS}
        pausada={pausada}
        onFin={onCerrar}
        className={error ? styles.toastTimerError : styles.toastTimerOk}
        testId="tiempo-aviso-alerta"
      />
    </article>
  )
}

AvisoAlerta.propTypes = {
  aviso: PropTypes.shape({
    intent: PropTypes.oneOf(['success', 'error']).isRequired,
    texto: PropTypes.string.isRequired,
    detalle: PropTypes.string,
    alerta: PropTypes.shape({
      producto: PropTypes.shape({ nombre: PropTypes.string, imagen: PropTypes.string }).isRequired,
    }),
  }).isRequired,
  onCerrar: PropTypes.func.isRequired,
}

// Aviso flotante tras eliminar una alerta (AB#532). Mientras se puede deshacer, dice qué se ha eliminado y ofrece
// «Deshacer» con la barrita del plazo; mientras se elimina en el servidor, lo dice; y, eliminada, muestra el mensaje
// del servidor un momento y se va. Con el ratón encima o el foco dentro, la cuenta se para.
function AvisoEliminada({ aviso, onDeshacer, onExpirar, onCerrar }) {
  const styles = useStyles()
  const [pausada, handlers] = usePausa()
  const { alerta, fase } = aviso
  const { producto } = alerta
  const eliminada = fase === 'eliminada'
  // En el móvil se puede quitar de en medio deslizándolo, sin cambiar lo que pasa con la alerta: mientras se puede
  // deshacer, es como dejar que acabe el plazo (se elimina, no se deshace); ya eliminada, se cierra. Mientras se envía,
  // solo se oculta y el aviso se cierra solo al terminar.
  const deslizar = useDeslizarParaCerrar(useEsMovil(), () => {
    if (fase === 'deshacible') onExpirar()
    else if (eliminada) setTimeout(onCerrar, SALIDA_MS)
  })

  return (
    <article
      aria-label="Alerta eliminada"
      className={styles.toast}
      style={deslizar.style}
      {...handlers}
      {...deslizar.handlers}
    >
      <div className={styles.toastBody}>
        <span className={styles.toastMedia}>
          <img
            className={mergeClasses(styles.toastImage, !producto.imagen && styles.toastPlaceholder)}
            src={producto.imagen ? resolveImageUrl(producto.imagen) : SIN_IMAGEN}
            alt=""
          />
          <span key={fase} className={mergeClasses(styles.toastBadge, eliminada && styles.toastBadgeOk)} aria-hidden="true">
            {eliminada ? <Checkmark16Filled /> : <Delete16Filled />}
          </span>
        </span>
        <span className={styles.toastText}>
          <Text className={styles.toastTitle}>{eliminada ? aviso.texto : ALERTA_ELIMINADA}</Text>
          <Text size={200} className={styles.toastProduct}>
            {fase === 'enviando' ? 'Eliminando…' : producto.nombre}
          </Text>
        </span>
        {fase === 'deshacible' && (
          <Button className={styles.undoButton} icon={<ArrowUndo16Regular />} onClick={onDeshacer}>
            Deshacer
          </Button>
        )}
      </div>
      {fase === 'deshacible' && <BarraDeTiempo duracion={PLAZO_DESHACER_MS} pausada={pausada} onFin={onExpirar} />}
      {eliminada && (
        <BarraDeTiempo
          duracion={PLAZO_CIERRE_MS}
          pausada={pausada}
          onFin={onCerrar}
          className={styles.toastTimerOk}
        />
      )}
    </article>
  )
}

AvisoEliminada.propTypes = {
  aviso: PropTypes.shape({
    alerta: PropTypes.shape({
      producto: PropTypes.shape({ nombre: PropTypes.string, imagen: PropTypes.string }).isRequired,
    }).isRequired,
    fase: PropTypes.oneOf(['deshacible', 'enviando', 'eliminada']).isRequired,
    texto: PropTypes.string,
  }).isRequired,
  onDeshacer: PropTypes.func.isRequired,
  onExpirar: PropTypes.func.isRequired,
  onCerrar: PropTypes.func.isRequired,
}

const ERROR_AL_MARCAR = 'No se ha podido marcar la alerta como leída. Inténtalo de nuevo.'
const ALERTA_YA_NO_EXISTE = 'Esa alerta ya no existe. Hemos actualizado tu lista.'
const ALERTA_ELIMINADA = 'Alerta eliminada'
const ERROR_AL_ELIMINAR = 'No se ha podido eliminar la alerta. Inténtalo de nuevo.'
// Lo que dura «Deshacer» tras eliminar una alerta (AB#532): pasado ese plazo se elimina de verdad. Y lo que se queda el
// aviso, ya eliminada, antes de irse.
const PLAZO_DESHACER_MS = 6000
const PLAZO_CIERRE_MS = 2500
// Lo que se queda el aviso de marcar como leída(s) (AB#530)
const PLAZO_AVISO_MS = 4000
const ALERTA_LEIDA = 'Alerta marcada como leída'
const ALERTAS_LEIDAS = 'Alertas marcadas como leídas'
const ERROR_AL_MARCAR_TODAS = 'No se han podido marcar tus alertas como leídas. Inténtalo de nuevo.'

const sinElemento = (conjunto, elemento) => {
  const resultado = new Set(conjunto)
  resultado.delete(elemento)
  return resultado
}

// Envía ya la eliminación que aún se podía deshacer, si la hay, sin esperar a que acabe el plazo
const enviarYa = (pendiente) => {
  const enCurso = pendiente.current
  pendiente.current = null
  enCurso?.enviar()
}

// «Mis alertas» del cliente (AB#529): las bajadas de precio y las vueltas a estar disponibles de sus productos
// favoritos, de la más reciente a la más antigua, presentadas como los carteles de una tienda. No se envían por correo:
// se ven aquí. Desde AB#531 cada alerta nueva se puede marcar como leída: sigue en la lista, pero deja de ser nueva, y
// el contador de la cabecera se actualiza. Desde AB#532 cada alerta se puede eliminar con «Eliminar»: desaparece al
// momento (de la lista, del contador y de la campanita) y un aviso flotante permite deshacerlo durante unos segundos;
// pasado ese plazo, al eliminar otra o al salir de la página, se pide al backend que la elimine. Paginada, por si se
// acumulan muchas; el número de sin leer es el de todas las páginas, el mismo que la campanita.
export default function AlertsPage() {
  const pageStyles = usePageStyles()
  const styles = useStyles()
  const [pagina, setPagina] = useState(1)
  const fetcher = useCallback(
    () => getAlerts({ page: pagina, size: TAMANO_PAGINA_ALERTAS }).then(completarPaginacion),
    [pagina],
  )
  const { data, failed, retry } = useApiQuery(fetcher)
  const { sinLeer, marcarLeida, marcarTodasLeidas, recargar, ocultar, mostrar } = useAlerts()
  // La alerta elegida en la campanita (AB#530), que llega en el estado de la navegación
  const location = useLocation()
  const destacada = location.state?.destacada ?? null
  // Si se elige otra alerta en la campanita estando ya aquí, la página no se vuelve a montar: se piden de nuevo, porque
  // la elegida se acaba de marcar como leída. La campanita enseña las más recientes: se vuelve a la primera página
  const primeraVisita = useRef(location.key)
  const reintentar = useRef(retry)
  useEffect(() => {
    reintentar.current = retry
  })
  useEffect(() => {
    if (location.key === primeraVisita.current) return
    setPagina(1)
    reintentar.current()
  }, [location.key])
  // Las que se marcan en esta visita, sin volver a pedir la lista; `marcando` es la que espera respuesta
  const [leidas, setLeidas] = useState(() => new Set())
  const [marcando, setMarcando] = useState(null)
  const [marcandoTodas, setMarcandoTodas] = useState(false)
  // Aviso flotante de marcar como leída(s) o de error (AB#530); `id` lo vuelve a montar con su plazo entero
  const [aviso, setAviso] = useState(null)
  const siguienteAviso = useRef(0)
  const mostrarAviso = (nuevo) => {
    siguienteAviso.current += 1
    setAviso({ ...nuevo, id: siguienteAviso.current })
  }
  // Las que se eliminan en esta visita (aún deshacibles o ya eliminadas); `pendiente` es la que se puede deshacer y
  // `eliminando`, la que enseña el aviso flotante
  const [eliminadas, setEliminadas] = useState(() => new Set())
  const [eliminando, setEliminando] = useState(null)
  const [focoEliminar, setFocoEliminar] = useState(null)
  const pendiente = useRef(null)
  const titulo = useRef(null)
  const alertas = data?.alertas
    .filter((alerta) => !eliminadas.has(alerta.id))
    .map((alerta) => (leidas.has(alerta.id) ? { ...alerta, leida: true } : alerta))
  // Las que le quedan al cliente en todas las páginas, sin las que acaba de eliminar de esta
  const restantes = data ? data.totalItems - data.alertas.filter((alerta) => eliminadas.has(alerta.id)).length : 0

  // Si se sale de la página con una eliminación aún deshacible, se envía ya
  useEffect(() => () => enviarYa(pendiente), [])

  // Si la página se ha quedado más allá de la última (p. ej. al eliminar las de la última), se pasa a la última. Se
  // ajusta al pintar, sin efecto: con la nueva página la condición deja de cumplirse
  if (data && data.alertas.length === 0 && pagina > 1 && data.totalPages < pagina) {
    setPagina(Math.max(1, data.totalPages))
  }

  // Cambiar de página envía ya la eliminación pendiente y lleva el foco al título, para empezar a leer desde arriba
  const cambiarPagina = (nueva) => {
    enviarYa(pendiente)
    setAviso(null)
    setPagina(nueva)
    titulo.current?.focus()
  }

  // Cambia la fase del aviso solo si sigue siendo el de esa alerta (entretanto se puede haber eliminado otra)
  const pasarAviso = (id, cambio) =>
    setEliminando((actual) => (actual?.alerta.id === id ? cambio(actual) : actual))

  const enviarEliminacion = async (alerta) => {
    pasarAviso(alerta.id, (actual) => ({ ...actual, fase: 'enviando' }))
    try {
      const respuesta = await deleteAlert(alerta.id)
      pasarAviso(alerta.id, (actual) => ({
        ...actual,
        fase: 'eliminada',
        texto: respuesta?.mensaje ?? ALERTA_ELIMINADA,
      }))
      // La página se vuelve a pedir para que la ocupe la siguiente alerta, si la hay en otra página
      retry()
      recargar()
    } catch (error) {
      pasarAviso(alerta.id, () => null)
      if (error?.code === 'ALERT_NOT_FOUND') {
        // Ya no estaba: no vuelve a la lista
        mostrarAviso({ intent: 'error', texto: ALERTA_YA_NO_EXISTE })
        retry()
        recargar()
        return
      }
      setEliminadas((anteriores) => sinElemento(anteriores, alerta.id))
      mostrar(alerta.id)
      mostrarAviso({ intent: 'error', texto: ERROR_AL_ELIMINAR })
    }
  }

  // Eliminar otra alerta o marcar una como leída envía ya la eliminación que se podía deshacer. La tarjeta desaparece:
  // el foco pasa al «Eliminar» de la siguiente (o de la anterior, o al título si no queda ninguna). No pasa a
  // «Deshacer»: con el foco dentro del aviso la cuenta se pararía.
  const eliminar = (alerta) => {
    enviarYa(pendiente)
    pendiente.current = { id: alerta.id, enviar: () => enviarEliminacion(alerta) }
    const posicion = alertas.findIndex((candidata) => candidata.id === alerta.id)
    const vecina = alertas[posicion + 1] ?? alertas[posicion - 1]
    if (vecina) setFocoEliminar({ id: vecina.id })
    else titulo.current?.focus()
    setEliminadas((anteriores) => new Set(anteriores).add(alerta.id))
    ocultar(alerta)
    setAviso(null)
    setEliminando({ alerta, fase: 'deshacible' })
  }

  const deshacer = () => {
    const enCurso = pendiente.current
    if (!enCurso) return
    pendiente.current = null
    setEliminadas((anteriores) => sinElemento(anteriores, enCurso.id))
    mostrar(enCurso.id)
    setEliminando(null)
    setFocoEliminar({ id: enCurso.id })
  }

  // Devuelve si se ha marcado, para que la alerta mueva el foco
  const marcarComoLeida = async (alerta) => {
    enviarYa(pendiente)
    setMarcando(alerta.id)
    setAviso(null)
    try {
      const respuesta = await markAlertAsRead(alerta.id)
      setLeidas((anteriores) => new Set(anteriores).add(alerta.id))
      mostrarAviso({ intent: 'success', texto: respuesta?.mensaje ?? ALERTA_LEIDA, detalle: alerta.producto.nombre, alerta })
      // El contador baja al momento; la recarga trae el número real
      marcarLeida(alerta)
      recargar()
      return true
    } catch (error) {
      const yaNoExiste = error?.code === 'ALERT_NOT_FOUND'
      mostrarAviso({ intent: 'error', texto: yaNoExiste ? ALERTA_YA_NO_EXISTE : ERROR_AL_MARCAR, alerta })
      if (yaNoExiste) {
        retry()
        recargar()
      }
      return false
    } finally {
      setMarcando(null)
    }
  }

  // Todas de una vez (AB#530): se quedan en la lista, ya sin el distintivo de nuevas
  const marcarTodas = async () => {
    enviarYa(pendiente)
    setMarcandoTodas(true)
    setAviso(null)
    try {
      const respuesta = await markAllAlertsAsRead()
      setLeidas((anteriores) => new Set([...anteriores, ...alertas.map((alerta) => alerta.id)]))
      mostrarAviso({ intent: 'success', texto: respuesta?.mensaje ?? ALERTAS_LEIDAS, detalle: 'Ya estás al día' })
      // Se marcan las de todas las páginas, no solo las que se ven
      marcarTodasLeidas()
      recargar()
    } catch {
      mostrarAviso({ intent: 'error', texto: ERROR_AL_MARCAR_TODAS })
    } finally {
      setMarcandoTodas(false)
    }
  }

  return (
    <main className={pageStyles.page}>
      <div className={pageStyles.heading}>
        <div className={pageStyles.titleBlock}>
          <Title1 as="h1" ref={titulo} tabIndex={-1} className={pageStyles.title}>
            Mis alertas
          </Title1>
          <Text className={pageStyles.subtitle}>Las rebajas y las vueltas al stock de tus productos favoritos.</Text>
          {sinLeer > 0 && <Text className={styles.unreadCount}>{textoSinLeer(sinLeer)}</Text>}
        </div>
        {sinLeer > 0 && (
          <Button
            className={styles.markAllButton}
            icon={<CheckmarkCircle20Regular />}
            disabled={marcandoTodas || marcando !== null}
            onClick={marcarTodas}
          >
            {marcandoTodas ? 'Marcando…' : 'Marcar todas como leídas'}
          </Button>
        )}
      </div>
      {/* Región viva siempre presente: así se anuncia el resultado de marcar una alerta como leída o eliminarla. El
          aviso de eliminar flota abajo a la derecha, pero se anuncia desde aquí. Mientras se puede deshacer, la cuenta
          se para con el foco dentro, así que nunca caduca con el foco en «Deshacer» */}
      <div aria-live="polite" className={styles.toastStack}>
        {aviso && <AvisoAlerta key={aviso.id} aviso={aviso} onCerrar={() => setAviso(null)} />}
        {eliminando && (
          <AvisoEliminada
            key={eliminando.alerta.id}
            aviso={eliminando}
            onDeshacer={deshacer}
            onExpirar={() => enviarYa(pendiente)}
            onCerrar={() => setEliminando(null)}
          />
        )}
      </div>
      {failed && (
        <MessageBar intent="error">
          <MessageBarBody>No se han podido cargar tus alertas. Inténtalo de nuevo.</MessageBarBody>
          <MessageBarActions>
            <Button onClick={retry}>Reintentar</Button>
          </MessageBarActions>
        </MessageBar>
      )}
      {!alertas && !failed && <Spinner label="Cargando tus alertas…" className={pageStyles.loading} />}
      {data && restantes === 0 && (
        <EmptyState
          icon={<Alert24Regular />}
          title="No tienes alertas"
          description="Te avisaremos aquí cuando baje el precio de un producto favorito o vuelva a estar disponible."
        >
          <LinkButton to={PATHS.FAVORITES} appearance="primary">
            Ver mis favoritos
          </LinkButton>
        </EmptyState>
      )}
      {alertas?.length > 0 && (
        <ul aria-label="Tus alertas" className={styles.list}>
          {alertas.map((alerta) => (
            <li key={alerta.id}>
              <AlertItem
                alerta={alerta}
                marcando={marcando === alerta.id}
                destacada={destacada === alerta.id}
                focoEliminar={focoEliminar?.id === alerta.id ? focoEliminar : null}
                onMarcarLeida={marcarComoLeida}
                onEliminar={eliminar}
              />
            </li>
          ))}
        </ul>
      )}
      {data && restantes > 0 && (
        <Pagination
          page={data.page}
          totalPages={data.totalPages}
          totalItems={data.totalItems}
          pageSize={data.size}
          itemLabel="alertas"
          onPageChange={cambiarPagina}
        />
      )}
    </main>
  )
}
