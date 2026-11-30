import PropTypes from 'prop-types'
import { useEffect, useRef, useState } from 'react'
import { Button, Text, makeStyles, mergeClasses, tokens } from '@fluentui/react-components'
import {
  AlertOn24Regular,
  ArrowRight16Regular,
  ArrowTrendingDown16Filled,
  BoxCheckmark16Filled,
  Checkmark16Regular,
  CheckmarkCircle16Regular,
  Dismiss20Regular,
  Sparkle16Filled,
} from '@fluentui/react-icons'
import { Link, useNavigate } from 'react-router-dom'
import { markAlertAsRead, markAllAlertsAsRead } from '../../api/alerts'
import { PATHS } from '../../routes/paths'
import { formatPrice, resolveImageUrl } from '../../utils/format'
import { MORADO_TEXTO, NARANJA, ROJO, SIN_IMAGEN, VERDE, esBajadaConPrecios } from './alertPresentation'
import { haceCuanto, textoSinLeer } from './alertsText'
import { useAlerts } from './useAlerts'

// Cuántas alertas caben en el desplegable: las más recientes; el resto, en «Mis alertas»
const MAXIMO = 5

const useStyles = makeStyles({
  // El contenedor (en AppHeader) es el mismo panel que el del carrito; aquí, su cabecera, su cuerpo y su pie
  panel: { display: 'flex', flexDirection: 'column', flexGrow: 1, minHeight: 0 },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: tokens.spacingHorizontalS,
    padding: `${tokens.spacingVerticalM} ${tokens.spacingHorizontalL}`,
    borderBottom: '1px solid #F3D2BA',
    backgroundColor: '#FFF4EA',
  },
  heading: { display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0 },
  title: {
    margin: 0,
    color: tokens.colorNeutralForeground1,
    fontSize: tokens.fontSizeBase400,
    fontWeight: tokens.fontWeightSemibold,
    ':focus': { outlineStyle: 'none' },
  },
  status: { color: tokens.colorNeutralForeground3 },
  statusAlDia: { color: VERDE, fontWeight: tokens.fontWeightSemibold },
  headerActions: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalXS,
    flexShrink: 0,
  },
  markAll: {
    minWidth: '32px',
    width: '32px',
    height: '32px',
    padding: 0,
    color: VERDE,
    '& .fui-Button__icon': { color: VERDE },
    ':hover': { color: VERDE, backgroundColor: '#ECFDF3' },
  },
  list: {
    listStyleType: 'none',
    margin: 0,
    padding: tokens.spacingVerticalS,
    minHeight: 0,
    overflowY: 'auto',
  },
  item: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalXS,
    borderRadius: '14px',
    transitionProperty: 'background-color',
    transitionDuration: tokens.durationFaster,
    ':hover': { backgroundColor: tokens.colorNeutralBackground1Hover },
  },
  // Una nueva lleva el fondo cálido de la marca y un punto a la izquierda
  itemNueva: {
    backgroundColor: '#FFF6ED',
    ':hover': { backgroundColor: '#FEECDC' },
  },
  open: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalM,
    flexGrow: 1,
    minWidth: 0,
    padding: `${tokens.spacingVerticalS} ${tokens.spacingHorizontalS} ${tokens.spacingVerticalS} ${tokens.spacingHorizontalL}`,
    border: 'none',
    borderRadius: '14px',
    backgroundColor: 'transparent',
    color: 'inherit',
    font: 'inherit',
    textAlign: 'left',
    cursor: 'pointer',
    ':focus-visible': { outline: `2px solid ${NARANJA}`, outlineOffset: '-2px' },
  },
  dot: {
    position: 'absolute',
    left: '6px',
    top: '50%',
    width: '8px',
    height: '8px',
    marginTop: '-4px',
    borderRadius: tokens.borderRadiusCircular,
    backgroundColor: NARANJA,
    boxShadow: '0 0 0 3px rgba(181, 71, 8, 0.15)',
  },
  thumb: {
    flexShrink: 0,
    width: '48px',
    height: '48px',
    borderRadius: '12px',
    objectFit: 'cover',
    backgroundColor: tokens.colorNeutralBackground3,
  },
  thumbPlaceholder: { boxSizing: 'border-box', padding: '12px', objectFit: 'contain' },
  thumbLeida: { filter: 'grayscale(40%)', opacity: 0.8 },
  texts: { display: 'flex', flexDirection: 'column', gap: '1px', minWidth: 0, flexGrow: 1 },
  top: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: tokens.spacingHorizontalS },
  tipo: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    fontSize: tokens.fontSizeBase200,
    fontWeight: tokens.fontWeightSemibold,
  },
  tipoBajada: { color: ROJO },
  tipoDisponible: { color: VERDE },
  tipoNovedad: { color: MORADO_TEXTO },
  time: { flexShrink: 0, color: tokens.colorNeutralForeground3, fontSize: tokens.fontSizeBase100 },
  name: {
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    color: tokens.colorNeutralForeground1,
    fontWeight: tokens.fontWeightSemibold,
  },
  nameLeida: { fontWeight: tokens.fontWeightRegular },
  detail: {
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
  },
  price: { color: tokens.colorNeutralForeground1, fontWeight: tokens.fontWeightBold },
  mark: {
    flexShrink: 0,
    minWidth: '32px',
    marginRight: tokens.spacingHorizontalS,
    borderRadius: tokens.borderRadiusCircular,
    color: tokens.colorNeutralForeground3,
    ':hover': { color: VERDE, backgroundColor: '#ECFDF3' },
  },
  srOnly: {
    position: 'absolute',
    width: '1px',
    height: '1px',
    overflow: 'hidden',
    clip: 'rect(0 0 0 0)',
    whiteSpace: 'nowrap',
  },
  empty: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: tokens.spacingVerticalS,
    padding: `${tokens.spacingVerticalXXL} ${tokens.spacingHorizontalL}`,
    color: tokens.colorNeutralForeground3,
    textAlign: 'center',
  },
  error: {
    margin: `${tokens.spacingVerticalS} ${tokens.spacingHorizontalL} 0`,
    color: tokens.colorPaletteRedForeground1,
  },
  footer: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: tokens.spacingHorizontalS,
    padding: `${tokens.spacingVerticalM} ${tokens.spacingHorizontalL}`,
    borderTop: `1px solid ${tokens.colorNeutralStroke2}`,
    backgroundColor: tokens.colorNeutralBackground2,
  },
  verTodas: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalXS,
    marginInline: 'auto',
    color: NARANJA,
    fontWeight: tokens.fontWeightSemibold,
    textDecorationLine: 'none',
    ':hover': { textDecorationLine: 'underline' },
    ':focus-visible': { outline: `2px solid ${NARANJA}`, outlineOffset: '2px', borderRadius: tokens.borderRadiusSmall },
  },
})

const TIPOS = {
  BAJADA_PRECIO: { etiqueta: '¡Bajada de precio!', icono: <ArrowTrendingDown16Filled />, color: 'tipoBajada' },
  DISPONIBILIDAD: { etiqueta: '¡De nuevo en stock!', icono: <BoxCheckmark16Filled />, color: 'tipoDisponible' },
  PRODUCTO_NUEVO: { etiqueta: '¡Novedad!', icono: <Sparkle16Filled />, color: 'tipoNovedad' },
}

// Una línea con lo que más importa de cada tipo: el precio rebajado, que vuelve a haber stock o dónde es nuevo
function Detalle({ alerta, styles }) {
  const { producto, categoria } = alerta
  if (esBajadaConPrecios(alerta)) {
    return (
      <span className={styles.detail}>
        <span className={styles.price}>{formatPrice(producto.precioNuevo)}</span> · antes{' '}
        <del>{formatPrice(producto.precioAnterior)}</del>
      </span>
    )
  }
  if (alerta.tipo === 'PRODUCTO_NUEVO') {
    const donde = categoria ? `Nuevo en ${categoria.nombre}` : 'Nuevo en tu categoría favorita'
    return (
      <span className={styles.detail}>
        {donde}
        {producto.precioActual != null && (
          <>
            {' · '}
            <span className={styles.price}>{formatPrice(producto.precioActual)}</span>
          </>
        )}
      </span>
    )
  }
  if (alerta.tipo === 'DISPONIBILIDAD') return <span className={styles.detail}>Vuelve a estar disponible</span>
  return null
}

Detalle.propTypes = {
  alerta: PropTypes.object.isRequired,
  styles: PropTypes.objectOf(PropTypes.string).isRequired,
}

// Desplegable de la campanita (AB#530): las últimas alertas, compactas, con lo justo de cada una; las nuevas con un
// punto y el fondo de la marca. Cada una se puede marcar como leída ahí mismo, y arriba se marcan todas. Pulsar una la
// marca como leída y abre «Mis alertas» con ella resaltada; abajo, «Ver todas las alertas» lleva a la página completa.
// `onCerrar(devolverFoco)` lo cierra: con la ✕, devolviendo el foco a la campanita; antes de navegar, sin hacerlo.
export default function AlertsPanel({ onCerrar }) {
  const styles = useStyles()
  const navigate = useNavigate()
  const { alertas, sinLeer, marcarLeida, marcarTodasLeidas, recargar } = useAlerts()
  const [ocupado, setOcupado] = useState(null)
  const [error, setError] = useState(null)
  const titulo = useRef(null)

  // Al abrirse, el foco entra en el desplegable (en su título), para que el lector de pantalla lo anuncie y se pueda
  // recorrer con el teclado. Así no depende de cuándo lo mueva Fluent
  useEffect(() => {
    titulo.current?.focus()
  }, [])
  const ultimas = alertas.slice(0, MAXIMO)

  const marcar = async (alerta) => {
    setOcupado(alerta.id)
    setError(null)
    try {
      await markAlertAsRead(alerta.id)
      marcarLeida(alerta.id)
    } catch (fallo) {
      setError('No se ha podido marcar la alerta como leída. Inténtalo de nuevo.')
      if (fallo?.code === 'ALERT_NOT_FOUND') recargar()
    } finally {
      setOcupado(null)
    }
  }

  const marcarTodas = async () => {
    setOcupado('todas')
    setError(null)
    try {
      await markAllAlertsAsRead()
      marcarTodasLeidas()
    } catch {
      setError('No se han podido marcar tus alertas como leídas. Inténtalo de nuevo.')
    } finally {
      setOcupado(null)
    }
  }

  // Se marca antes de ir, para que «Mis alertas» la reciba ya leída; si falla, se va igual
  const abrir = async (alerta) => {
    onCerrar(false)
    if (!alerta.leida) {
      try {
        await markAlertAsRead(alerta.id)
        marcarLeida(alerta.id)
      } catch {
        // «Mis alertas» la enseñará como nueva y se podrá marcar allí
      }
    }
    navigate(PATHS.ALERTS, { state: { destacada: alerta.id } })
  }

  return (
    <div className={styles.panel}>
      <div className={styles.header}>
        <div className={styles.heading}>
          <h2 ref={titulo} tabIndex={-1} className={styles.title}>
            Alertas
          </h2>
          {sinLeer > 0 ? (
            <Text size={200} className={styles.status}>
              {textoSinLeer(sinLeer)}
            </Text>
          ) : (
            alertas.length > 0 && (
              <Text size={200} className={styles.statusAlDia}>
                Estás al día
              </Text>
            )
          )}
        </div>
        <div className={styles.headerActions}>
          {sinLeer > 0 && (
            <Button
              appearance="subtle"
              size="small"
              className={styles.markAll}
              icon={<CheckmarkCircle16Regular />}
              disabled={ocupado !== null}
              onClick={marcarTodas}
              aria-label="Marcar todas las alertas como leídas"
              title="Marcar todas como leídas"
            />
          )}
          <Button
            appearance="subtle"
            size="small"
            icon={<Dismiss20Regular />}
            aria-label="Cerrar alertas"
            onClick={() => onCerrar(true)}
          />
        </div>
      </div>
      {error && (
        <Text role="alert" className={styles.error}>
          {error}
        </Text>
      )}
      {ultimas.length === 0 ? (
        <div className={styles.empty}>
          <AlertOn24Regular fontSize={40} aria-hidden="true" />
          <Text weight="semibold">No tienes alertas</Text>
          <Text size={200}>Te avisaremos aquí de las rebajas, el stock y las novedades de tus favoritos.</Text>
        </div>
      ) : (
        <ul aria-label="Últimas alertas" className={styles.list}>
          {ultimas.map((alerta) => {
            const tipo = TIPOS[alerta.tipo] ?? TIPOS.PRODUCTO_NUEVO
            const { producto, leida } = alerta
            return (
              <li key={alerta.id} className={mergeClasses(styles.item, !leida && styles.itemNueva)}>
                {!leida && <span className={styles.dot} aria-hidden="true" />}
                <button type="button" className={styles.open} onClick={() => abrir(alerta)}>
                  <img
                    className={mergeClasses(
                      styles.thumb,
                      !producto.imagen && styles.thumbPlaceholder,
                      leida && styles.thumbLeida,
                    )}
                    src={producto.imagen ? resolveImageUrl(producto.imagen) : SIN_IMAGEN}
                    alt=""
                  />
                  <span className={styles.texts}>
                    <span className={mergeClasses(styles.name, leida && styles.nameLeida)}>{producto.nombre}</span>
                    <span className={styles.top}>
                      <span className={mergeClasses(styles.tipo, styles[tipo.color])}>
                        <span aria-hidden="true">{tipo.icono}</span>
                        {tipo.etiqueta}
                      </span>
                      <span className={styles.time}>{haceCuanto(alerta.fecha)}</span>
                    </span>
                    <Detalle alerta={alerta} styles={styles} />
                    {!leida && <span className={styles.srOnly}>Nueva</span>}
                  </span>
                </button>
                {!leida && (
                  <Button
                    appearance="subtle"
                    size="small"
                    className={styles.mark}
                    icon={<Checkmark16Regular />}
                    disabled={ocupado !== null}
                    onClick={() => marcar(alerta)}
                    aria-label={`Marcar como leída la alerta de ${producto.nombre}`}
                    title="Marcar como leída"
                  />
                )}
              </li>
            )
          })}
        </ul>
      )}
      <div className={styles.footer}>
        <Link to={PATHS.ALERTS} className={styles.verTodas} onClick={() => onCerrar(false)}>
          Ver todas las alertas
          <ArrowRight16Regular aria-hidden="true" />
        </Link>
      </div>
    </div>
  )
}

AlertsPanel.propTypes = {
  onCerrar: PropTypes.func.isRequired,
}
