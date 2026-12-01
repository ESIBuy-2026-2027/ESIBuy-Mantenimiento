import PropTypes from 'prop-types'
import { useEffect, useId, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  Button,
  MessageBar,
  MessageBarActions,
  MessageBarBody,
  Spinner,
  Text,
  makeStyles,
  mergeClasses,
  tokens,
} from '@fluentui/react-components'
import {
  BuildingShop20Regular,
  Cart24Regular,
  Delete20Regular,
  Dismiss20Regular,
} from '@fluentui/react-icons'
import LinkButton from '../../components/LinkButton'
import { useDesplegableUnico } from '../../hooks/useDesplegableUnico'
import { PATHS, getProductDetailPath } from '../../routes/paths'
import { formatPrice, resolveImageUrl } from '../../utils/format'
import QuantityStepper from './QuantityStepper'
import { useCart } from './useCart'

const useStyles = makeStyles({
  // Acceso integrado en la navegación superior.
  fab: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    flexShrink: 0,
  },
  fabButton: {
    minWidth: 'auto',
    minHeight: '40px',
    // En el móvil, 44 px de alto para el dedo, como el resto de accesos de la cabecera del cliente
    padding: `0 ${tokens.spacingHorizontalM}`,
    '@media (max-width: 767px)': {
      minHeight: '44px',
      paddingLeft: tokens.spacingHorizontalS,
      paddingRight: tokens.spacingHorizontalS,
    },
    gap: tokens.spacingHorizontalXS,
    border: '1px solid transparent',
    borderRadius: tokens.borderRadiusCircular,
    backgroundColor: 'transparent',
    color: '#713512',
    fontWeight: tokens.fontWeightRegular,
    transitionProperty: 'background-color, color, border-color',
    transitionDuration: tokens.durationFaster,
    ':hover': {
      backgroundColor: '#FCE8D5',
      color: '#B54708',
    },
    ':active': {
      backgroundColor: '#F8D7B8',
      color: '#963B08',
    },
  },
  fabButtonActive: {
    backgroundColor: '#FFF1E3',
    color: '#A83F08',
    ':hover': {
      backgroundColor: '#FCE4CC',
      color: '#963B08',
    },
  },
  fabLabel: {
    '@media (max-width: 767px)': {
      position: 'absolute',
      width: '1px',
      height: '1px',
      padding: 0,
      margin: '-1px',
      overflow: 'hidden',
      clip: 'rect(0, 0, 0, 0)',
      whiteSpace: 'nowrap',
      border: 0,
    },
  },
  countInline: {
    marginLeft: '2px',
    color: '#B54708',
    fontWeight: tokens.fontWeightSemibold,
    fontVariantNumeric: 'tabular-nums',
  },
  panel: {
    position: 'fixed',
    top: '72px',
    right: tokens.spacingHorizontalL,
    '@media (max-width: 767px)': {
      top: 'calc(64px + env(safe-area-inset-top, 0px))',
      left: tokens.spacingHorizontalS,
      right: tokens.spacingHorizontalS,
      width: 'auto',
      maxHeight: 'calc(100dvh - 88px)',
    },
    zIndex: 1200,
    display: 'flex',
    flexDirection: 'column',
    width: 'min(400px, calc(100vw - 32px))',
    maxHeight: 'min(72vh, 580px)',
    backgroundColor: tokens.colorNeutralBackground1,
    border: '1px solid #F3C39F',
    borderRadius: tokens.borderRadiusXLarge,
    boxShadow: tokens.shadow64,
    overflow: 'hidden',
    outlineStyle: 'none',
    animationName: {
      from: { opacity: 0, transform: 'translateY(12px) scale(0.98)' },
      to: { opacity: 1, transform: 'translateY(0) scale(1)' },
    },
    animationDuration: tokens.durationNormal,
    animationTimingFunction: tokens.curveDecelerateMid,
    '@media (prefers-reduced-motion: reduce)': {
      animationName: 'none',
    },
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: tokens.spacingHorizontalS,
    padding: `${tokens.spacingVerticalM} ${tokens.spacingHorizontalL}`,
    borderBottom: '1px solid #F3D2BA',
    backgroundColor: '#FFF4EA',
  },
  title: {
    margin: 0,
    fontSize: tokens.fontSizeBase400,
    fontWeight: tokens.fontWeightSemibold,
  },
  count: {
    color: tokens.colorNeutralForeground3,
    marginLeft: tokens.spacingHorizontalS,
    fontWeight: tokens.fontWeightRegular,
  },
  body: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalM,
    padding: tokens.spacingHorizontalL,
    minHeight: 0,
    overflowY: 'auto',
  },
  group: {
    display: 'flex',
    flexDirection: 'column',
    flexShrink: 0,
    overflow: 'hidden',
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    borderRadius: tokens.borderRadiusLarge,
  },
  groupHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalS,
    margin: 0,
    padding: `${tokens.spacingVerticalS} ${tokens.spacingHorizontalM}`,
    fontSize: tokens.fontSizeBase300,
    fontWeight: tokens.fontWeightSemibold,
    backgroundColor: tokens.colorBrandBackground2,
    color: tokens.colorBrandForeground1,
  },
  groupPay: {
    display: 'flex',
    justifyContent: 'flex-end',
    padding: `${tokens.spacingVerticalS} ${tokens.spacingHorizontalM}`,
  },
  lines: {
    display: 'flex',
    flexDirection: 'column',
    margin: 0,
    padding: 0,
    listStyleType: 'none',
    maxHeight: '236px',
    overflowY: 'auto',
  },
  line: {
    display: 'grid',
    gridTemplateColumns: '48px minmax(0, 1fr) auto',
    columnGap: tokens.spacingHorizontalM,
    alignItems: 'center',
    padding: tokens.spacingHorizontalM,
    ':not(:first-child)': {
      borderTop: `1px solid ${tokens.colorNeutralStroke2}`,
    },
  },
  thumb: {
    width: '48px',
    height: '48px',
    objectFit: 'cover',
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: tokens.colorNeutralBackground3,
  },
  lineInfo: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXXS,
    minWidth: 0,
  },
  lineName: {
    color: tokens.colorNeutralForeground1,
    fontWeight: tokens.fontWeightSemibold,
    textDecoration: 'none',
    overflowWrap: 'anywhere',
    ':hover': {
      textDecoration: 'underline',
    },
  },
  lineEnd: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-end',
    gap: tokens.spacingVerticalXXS,
  },
  subtotal: {
    fontWeight: tokens.fontWeightBold,
    fontVariantNumeric: 'tabular-nums',
  },
  muted: {
    color: tokens.colorNeutralForeground3,
  },
  footer: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: tokens.spacingHorizontalS,
    padding: `${tokens.spacingVerticalM} ${tokens.spacingHorizontalL}`,
    borderTop: `1px solid ${tokens.colorNeutralStroke2}`,
    backgroundColor: tokens.colorNeutralBackground2,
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
    color: tokens.colorPaletteRedForeground1,
  },
})

const productos = (n) => `${n} ${n === 1 ? 'producto' : 'productos'}`

function buttonLabel(status, count) {
  if (status !== 'ready') return 'Carrito'
  return count === 0 ? 'Carrito, vacío' : `Carrito, ${productos(count)}`
}

// Un proveedor del carrito: su cabecera («Proveedor: total»), sus productos y los controles de cada uno.
function VendorGroup({ group, busy, onQuantity, onRemove, styles }) {
  const headingId = useId()

  return (
    <section aria-labelledby={headingId} className={styles.group}>
      <h3 id={headingId} className={styles.groupHeader}>
        <BuildingShop20Regular aria-hidden="true" />
        <span>
          {group.vendedor.nombreComercial}: {formatPrice(group.total)}
        </span>
      </h3>
      <ul className={styles.lines}>
        {group.lineas.map((line) => (
          <li key={line.productoId} className={styles.line}>
            <img className={styles.thumb} src={resolveImageUrl(line.imagen) || undefined} alt="" />
            <div className={styles.lineInfo}>
              <Link to={getProductDetailPath(line.productoId)} className={styles.lineName}>
                {line.nombre}
              </Link>
              <Text size={200} className={styles.muted}>
                {formatPrice(line.precioUnitario)} por unidad
              </Text>
              <QuantityStepper
                value={line.cantidad}
                max={line.stock}
                label={`Cantidad de ${line.nombre}`}
                disabled={busy}
                onChange={(quantity) => onQuantity(line.productoId, quantity)}
              />
            </div>
            <div className={styles.lineEnd}>
              <span className={styles.subtotal}>{formatPrice(line.subtotal)}</span>
              <Button
                appearance="subtle"
                size="small"
                icon={<Delete20Regular />}
                aria-label={`Quitar ${line.nombre}`}
                disabled={busy}
                onClick={() => onRemove(line.productoId)}
              />
            </div>
          </li>
        ))}
      </ul>
      <div className={styles.groupPay}>
        <LinkButton to={`${PATHS.CHECKOUT}?vendedor=${encodeURIComponent(group.vendedor.id)}`} appearance="primary">
          {`Pagar a ${group.vendedor.nombreComercial}`}
        </LinkButton>
      </div>
    </section>
  )
}

// El carrito del cliente (HU9) se integra en la navegación superior con una etiqueta visible y el contador de productos.
export default function CartWidget() {
  const styles = useStyles()
  const { cart, status, setQuantity, remove, clear, reload } = useCart()
  // El panel está abierto en la página en la que se abrió: al cambiar de página se cierra.
  const { pathname } = useLocation()
  const [openPath, setOpenPath] = useState(null)
  const open = openPath === pathname
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const panel = useRef(null)
  const button = useRef(null)
  // Si se abre la campanita de alertas, el carrito se cierra (AB#530)
  useDesplegableUnico('carrito', open, () => setOpenPath(null))

  // Al abrir el panel, el foco pasa a él (para que Escape lo cierre); al cerrarlo, vuelve al botón.
  // Al abrir el panel, el foco pasa a él. Escape cierra el panel y devuelve el foco al botón.
  useEffect(() => {
    if (open) {
      panel.current?.focus()
    }
  }, [open])

  useEffect(() => {
    if (!open) return undefined

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setOpenPath(null)
        button.current?.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  if (status === 'idle') return null

  const close = () => {
    setOpenPath(null)
    button.current?.focus()
  }

  // Lanza una operación sobre el carrito y avisa si el servidor la rechaza.
  const run = async (operation) => {
    setBusy(true)
    setError('')
    try {
      await operation()
    } catch (failure) {
      setError(
        failure?.code === 'INSUFFICIENT_STOCK'
          ? 'No hay existencias suficientes.'
          : 'No se ha podido actualizar el carrito.',
      )
    } finally {
      setBusy(false)
    }
  }

  const count = cart.totalProductos

  return (
    <>
      {open && (
        <section
          ref={panel}
          aria-label="Tu carrito"
          tabIndex={-1}
          className={styles.panel}
        >
          <div className={styles.header}>
            <h2 className={styles.title}>
              Tu carrito
              {status === 'ready' && count > 0 && <span className={styles.count}>{productos(count)}</span>}
            </h2>
            <Button appearance="subtle" size="small" icon={<Dismiss20Regular />} aria-label="Cerrar carrito" onClick={close} />
          </div>

          <div className={styles.body}>
            {status === 'loading' && <Spinner label="Cargando carrito…" />}

            {status === 'failed' && (
              <MessageBar intent="error">
                <MessageBarBody>No se ha podido cargar el carrito.</MessageBarBody>
                <MessageBarActions>
                  <Button onClick={reload}>Reintentar</Button>
                </MessageBarActions>
              </MessageBar>
            )}

            {status === 'ready' && cart.grupos.length === 0 && (
              <div className={styles.empty}>
                <Cart24Regular fontSize={40} aria-hidden="true" />
                <Text weight="semibold">Tu carrito está vacío</Text>
                <Text size={200}>Añade productos desde el listado o desde su detalle.</Text>
              </div>
            )}

            {status === 'ready' &&
              cart.grupos.map((group) => (
                <VendorGroup
                  key={group.vendedor.id}
                  group={group}
                  busy={busy}
                  styles={styles}
                  onQuantity={(productId, quantity) => run(() => setQuantity(productId, quantity))}
                  onRemove={(productId) => run(() => remove(productId))}
                />
              ))}

            {error && (
              <Text role="alert" size={200} className={styles.error}>
                {error}
              </Text>
            )}
          </div>

          {status === 'ready' && cart.grupos.length > 0 && (
            <div className={styles.footer}>
              <Button appearance="subtle" disabled={busy} onClick={() => run(clear)}>
                Vaciar carrito
              </Button>
            </div>
          )}
        </section>
      )}

      <div className={styles.fab}>
        <Button
          ref={button}
          appearance="subtle"
          size="medium"
          className={mergeClasses(styles.fabButton, open && styles.fabButtonActive)}
          icon={<Cart24Regular />}
          aria-label={buttonLabel(status, count)}
          title="Mi carrito"
          aria-expanded={open}
          onClick={() => setOpenPath(open ? null : pathname)}
        >
          {/* El nombre acompaña al icono y al contador de productos. */}
          <span className={styles.fabLabel}>Carrito</span>
          {status === 'ready' && count > 0 && <span className={styles.countInline}>({count})</span>}
        </Button>
      </div>
    </>
  )
}

VendorGroup.propTypes = {
  group: PropTypes.shape({
    vendedor: PropTypes.shape({ id: PropTypes.string.isRequired, nombreComercial: PropTypes.string.isRequired }).isRequired,
    total: PropTypes.number.isRequired,
    lineas: PropTypes.arrayOf(
      PropTypes.shape({
        productoId: PropTypes.string.isRequired,
        nombre: PropTypes.string.isRequired,
        imagen: PropTypes.string,
        cantidad: PropTypes.number.isRequired,
        precioUnitario: PropTypes.number.isRequired,
        subtotal: PropTypes.number.isRequired,
        stock: PropTypes.number.isRequired,
      }),
    ).isRequired,
  }).isRequired,
  busy: PropTypes.bool.isRequired,
  onQuantity: PropTypes.func.isRequired,
  onRemove: PropTypes.func.isRequired,
  styles: PropTypes.object.isRequired,
}
