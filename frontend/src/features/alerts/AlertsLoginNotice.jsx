
import { useEffect, useRef, useState } from 'react'
import { Text, makeStyles, mergeClasses, tokens } from '@fluentui/react-components'
import {
  ArrowRight16Regular,
  ArrowTrendingDown20Filled,
  BoxCheckmark20Filled,
  Sparkle20Filled,
} from '@fluentui/react-icons'
import LinkButton from '../../components/LinkButton'
import { useDeslizarParaCerrar } from '../../hooks/useDeslizarParaCerrar'
import { useEsMovil } from '../../hooks/useEsMovil'
import { PATHS } from '../../routes/paths'
import { formatPrice, resolveImageUrl } from '../../utils/format'
import { MORADO, NARANJA, ROJO, SIN_IMAGEN, VERDE, esBajadaConPrecios, porcentajeRebaja } from './alertPresentation'
import { textoSinLeer } from './alertsText'
import { useAlerts } from './useAlerts'
import { useAvisoTrasIniciarSesion } from './useAvisoTrasIniciarSesion'

// En el móvil sale arriba, compacta, como las notificaciones del teléfono, y se puede descartar deslizándola
const MOVIL = '@media (max-width: 767px)'
// Lo que dura en pantalla antes de cerrarse sola (AB#531); en escritorio no se puede cerrar antes; en el móvil, sí,
// deslizándola
const DURACION_MS = 8000
// Lo que tarda en salir de la pantalla al descartarla deslizándola (useDeslizarParaCerrar)
const SALIDA_MS = 200

const useStyles = makeStyles({
  // Fija abajo a la derecha, por encima de la página y por debajo del carrito; en el móvil ocupa el ancho
  notification: {
    display: 'block',
    position: 'fixed',
    right: '24px',
    bottom: '24px',
    zIndex: 1250,
    width: 'min(400px, calc(100vw - 24px))',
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
    [MOVIL]: {
      top: 'calc(8px + env(safe-area-inset-top, 0px))',
      right: '8px',
      bottom: 'auto',
      left: '8px',
      width: 'auto',
      borderRadius: '16px',
      animationName: {
        from: { opacity: 0, transform: 'translateY(-24px)' },
        to: { opacity: 1, transform: 'translateY(0)' },
      },
      animationDuration: '300ms',
      animationTimingFunction: 'cubic-bezier(0.2, 0.9, 0.3, 1)',
    },
  },
  // Oculto visualmente, pero accesible para lectores de pantalla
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
  // Franja de color con el tipo de alerta, como el cartel de la tienda
  band: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalS,
    padding: `${tokens.spacingVerticalM} ${tokens.spacingHorizontalL}`,
    color: '#FFFFFF',
    fontWeight: tokens.fontWeightBold,
    letterSpacing: '0.02em',
    [MOVIL]: {
      padding: `${tokens.spacingVerticalXS} ${tokens.spacingHorizontalM}`,
      fontSize: tokens.fontSizeBase200,
    },
  },
  bandBajada: { backgroundImage: `linear-gradient(90deg, ${ROJO}, #F97066)` },
  bandDisponible: { backgroundImage: `linear-gradient(90deg, ${VERDE}, #32D583)` },
  bandNovedad: { backgroundImage: `linear-gradient(90deg, ${MORADO}, #9B8AFB)` },
  // Barrita que se vacía mientras corre el tiempo; con el ratón encima o el foco dentro se para
  timer: {
    height: '4px',
    transformOrigin: 'left center',
    animationName: {
      from: { transform: 'scaleX(1)' },
      to: { transform: 'scaleX(0)' },
    },
    animationDuration: `${DURACION_MS}ms`,
    animationTimingFunction: 'linear',
    animationFillMode: 'forwards',
  },
  timerPaused: { animationPlayState: 'paused' },
  body: {
    display: 'grid',
    gridTemplateColumns: '104px 1fr',
    columnGap: tokens.spacingHorizontalL,
    alignItems: 'center',
    padding: tokens.spacingHorizontalL,
    [MOVIL]: {
      gridTemplateColumns: '52px 1fr',
      columnGap: tokens.spacingHorizontalM,
      padding: `${tokens.spacingVerticalS} ${tokens.spacingHorizontalM}`,
    },
  },
  media: {
    position: 'relative',
    width: '104px',
    height: '104px',
    borderRadius: '14px',
    overflow: 'hidden',
    backgroundColor: tokens.colorNeutralBackground3,
    [MOVIL]: { width: '52px', height: '52px', borderRadius: '10px' },
  },
  image: { display: 'block', width: '100%', height: '100%', objectFit: 'cover' },
  placeholder: { display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%', height: '100%' },
  placeholderImage: { width: '32px', height: '32px' },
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
    transform: 'rotate(-6deg)',
  },
  text: { display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0 },
  name: {
    color: tokens.colorNeutralForeground2,
    fontWeight: tokens.fontWeightSemibold,
    overflowWrap: 'anywhere',
  },
  // El porqué, en grande y con el color del tipo
  reason: {
    fontSize: tokens.fontSizeBase600,
    lineHeight: tokens.lineHeightBase600,
    fontWeight: tokens.fontWeightBold,
    [MOVIL]: { fontSize: tokens.fontSizeBase400, lineHeight: tokens.lineHeightBase400 },
  },
  reasonBajada: { color: ROJO },
  reasonDisponible: { color: VERDE },
  reasonNovedad: { color: MORADO },
  prices: { display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', columnGap: tokens.spacingHorizontalS },
  newPrice: { color: tokens.colorNeutralForeground1, fontSize: tokens.fontSizeBase400, fontWeight: tokens.fontWeightBold },
  oldPrice: { color: tokens.colorNeutralForeground3 },
  footer: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: tokens.spacingHorizontalM,
    padding: `${tokens.spacingVerticalM} ${tokens.spacingHorizontalL}`,
    borderTop: `1px solid ${tokens.colorNeutralStroke2}`,
    backgroundColor: '#FFF8F1',
    [MOVIL]: { padding: `${tokens.spacingVerticalXS} ${tokens.spacingHorizontalM}` },
  },
  more: { color: '#65432F', fontWeight: tokens.fontWeightSemibold },
  cta: {
    color: '#FFFFFF',
    backgroundColor: NARANJA,
    borderRadius: tokens.borderRadiusCircular,
    ':hover': { color: '#FFFFFF', backgroundColor: '#93370D' },
    ':hover:active': { color: '#FFFFFF', backgroundColor: '#7A2E0E' },
    [MOVIL]: { minHeight: '44px' },
  },
})

// Cómo se cuenta cada tipo: la franja y el porqué en grande. PRODUCTO_NUEVO es de AB#530.
const TIPOS = {
  BAJADA_PRECIO: { etiqueta: '¡Bajada de precio!', icono: <ArrowTrendingDown20Filled />, color: 'Bajada' },
  DISPONIBILIDAD: { etiqueta: '¡De nuevo en stock!', icono: <BoxCheckmark20Filled />, color: 'Disponible' },
  PRODUCTO_NUEVO: { etiqueta: '¡Novedad!', icono: <Sparkle20Filled />, color: 'Novedad' },
}

function motivo(alerta) {
  if (esBajadaConPrecios(alerta)) {
    return `¡Baja un ${porcentajeRebaja(alerta.producto.precioAnterior, alerta.producto.precioNuevo)} %!`
  }
  if (alerta.tipo === 'BAJADA_PRECIO') return '¡Ha bajado de precio!'
  if (alerta.tipo === 'DISPONIBILIDAD') return '¡Vuelve a estar disponible!'
  // Producto nuevo (AB#530): con la categoría por la que se avisa, si sigue activa
  return alerta.categoria ? `¡Nuevo en ${alerta.categoria.nombre}!` : '¡Nuevo en tu categoría favorita!'
}

// Notificación de alertas sin leer justo al iniciar sesión (AB#529). Desde AB#531 sale abajo a la derecha y destaca la
// alerta sin leer más reciente: la foto del producto, el porqué en grande con el color de su tipo y, si es una rebaja,
// los precios; si hay más, lo dice. Mientras, la campanita de la cabecera suena. En escritorio no se puede cerrar: se
// va sola a los 8 segundos (decisión del equipo) o al navegar; en el móvil sale arriba, más compacta, y también se
// descarta deslizándola. Después sigue avisando el número de la campanita. Con el ratón encima o el foco en «Ver
// alertas» la cuenta se para, para que no desaparezca justo al ir a pulsarlo.
export default function AlertsLoginNotice() {
  const styles = useStyles()
  const { alertas, sinLeer } = useAlerts()
  const toca = useAvisoTrasIniciarSesion()
  const [cerrado, setCerrado] = useState(false)
  const [encima, setEncima] = useState(false)
  const [enfocado, setEnfocado] = useState(false)
  const restante = useRef(DURACION_MS)
  const visible = toca && !cerrado
  const pausado = encima || enfocado
  // En el móvil también se puede descartar deslizándola; se quita al acabar de salir de la pantalla
  const esMovil = useEsMovil()
  const deslizar = useDeslizarParaCerrar(esMovil, () => setTimeout(() => setCerrado(true), SALIDA_MS))

  // Al pausar se guarda lo que quedaba y al seguir se cuenta solo eso
  useEffect(() => {
    if (!visible || pausado) return undefined
    const inicio = Date.now()
    const temporizador = setTimeout(() => setCerrado(true), restante.current)
    return () => {
      clearTimeout(temporizador)
      restante.current = Math.max(0, restante.current - (Date.now() - inicio))
    }
  }, [visible, pausado])

  // La lista viene de la más reciente a la más antigua
  const alerta = alertas.find((candidata) => !candidata.leida)
  if (!visible || !alerta) return null

  const tipo = TIPOS[alerta.tipo] ?? TIPOS.PRODUCTO_NUEVO
  const { producto } = alerta
  const esBajada = esBajadaConPrecios(alerta)
  const mas = sinLeer - 1

  // Texto independiente para evitar la expresión ternaria anidada en el JSX
  let resumenAlertas = textoSinLeer(sinLeer)
  if (mas > 0) {
    const etiquetaAlerta = mas === 1 ? 'alerta más' : 'alertas más'
    resumenAlertas = `+${mas} ${etiquetaAlerta} sin leer`
  }

  return (
    <div
      className={styles.notification}
      onPointerEnter={() => setEncima(true)}
      onPointerLeave={() => setEncima(false)}
      style={deslizar.style}
      {...deslizar.handlers}
    >
      <output className={styles.srOnly} aria-label="Notificación de alertas">
        {`Notificación de alertas: ${tipo.etiqueta} ${producto.nombre}. ${motivo(alerta)}`}
      </output>

      <div className={mergeClasses(styles.band, styles[`band${tipo.color}`])}>
        <span aria-hidden="true">{tipo.icono}</span>
        <span>{tipo.etiqueta}</span>
      </div>

      <div className={styles.body}>
        <div className={styles.media}>
          {producto.imagen ? (
            <img className={styles.image} src={resolveImageUrl(producto.imagen)} alt={producto.nombre} />
          ) : (
            <span className={styles.placeholder}>
              <img className={styles.placeholderImage} src={SIN_IMAGEN} alt="Sin imagen" />
            </span>
          )}

          {esBajada && (
            <span className={styles.discount} aria-hidden="true">
              {`-${porcentajeRebaja(producto.precioAnterior, producto.precioNuevo)}%`}
            </span>
          )}
        </div>

        <div className={styles.text}>
          <Text className={styles.name}>{producto.nombre}</Text>
          <Text className={mergeClasses(styles.reason, styles[`reason${tipo.color}`])}>
            {motivo(alerta)}
          </Text>

          {esBajada && (
            <span className={styles.prices}>
              <span className={styles.newPrice}>{formatPrice(producto.precioNuevo)}</span>
              <Text size={200} className={styles.oldPrice}>
                Antes <del>{formatPrice(producto.precioAnterior)}</del>
              </Text>
            </span>
          )}

          {alerta.tipo === 'PRODUCTO_NUEVO' && producto.precioActual != null && (
            <span className={styles.newPrice}>{formatPrice(producto.precioActual)}</span>
          )}
        </div>
      </div>

      <div className={styles.footer}>
        <Text size={200} className={styles.more}>
          {resumenAlertas}
        </Text>

        <LinkButton
          to={PATHS.ALERTS}
          className={styles.cta}
          icon={<ArrowRight16Regular />}
          iconPosition="after"
          onFocus={() => setEnfocado(true)}
          onBlur={(evento) => {
            if (!evento.currentTarget.contains(evento.relatedTarget)) setEnfocado(false)
          }}
        >
          Ver alertas
        </LinkButton>
      </div>

      <div
        className={mergeClasses(styles.timer, styles[`band${tipo.color}`], pausado && styles.timerPaused)}
        aria-hidden="true"
        data-testid="tiempo-aviso"
      />
    </div>
  )
}
