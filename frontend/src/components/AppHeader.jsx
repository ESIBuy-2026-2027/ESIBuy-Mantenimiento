
import PropTypes from 'prop-types'
import { useEffect, useId, useRef, useState } from 'react'
import {
  Button,
  CounterBadge,
  Menu,
  MenuItem,
  MenuList,
  MenuPopover,
  MenuTrigger,
  makeStyles,
  mergeClasses,
  tokens,
} from '@fluentui/react-components'
import {
  Alert20Regular,
  ArrowExit20Regular,
  Bookmark20Regular,
  BoxMultiple20Regular,
  DataBarVertical20Regular,
  ChatWarning20Regular,
  Crown20Regular,
  Grid20Regular,
  Heart20Regular,
  Person20Regular,
  PersonAdd20Regular,
  Receipt20Regular,
} from '@fluentui/react-icons'
import AlertsLoginNotice from '../features/alerts/AlertsLoginNotice'
import AlertsPanel from '../features/alerts/AlertsPanel'
import { useDesplegableUnico } from '../hooks/useDesplegableUnico'
import { textoSinLeer } from '../features/alerts/alertsText'
import { useAlerts } from '../features/alerts/useAlerts'
import { useAvisoTrasIniciarSesion } from '../features/alerts/useAvisoTrasIniciarSesion'
import CartWidget from '../features/cart/CartWidget'
import { getProfile } from '../api/profile'
import { useApiQuery } from '../hooks/useApiQuery'
import { PREMIUM_STATUS_CHANGED } from '../features/premium/premiumEvents'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ROLES, getHomePath } from '../auth/roles'
import { useAuth } from '../auth/useAuth'
import { PATHS } from '../routes/paths'
import LinkButton from './LinkButton'

// Tres tamaños. En móvil, el logotipo y los accesos del cliente comparten una única fila.
const MOVIL = '@media (max-width: 767px)'
const MOVIL_ESTRECHO = '@media (max-width: 600px)'
const MEDIO = '@media (min-width: 768px) and (max-width: 1279px)'
// Con sesión de cliente (AppLayout marca <html> con data-zona-cliente), en el móvil los accesos miden 44 px de alto,
// lo mínimo para el dedo. Al vendedor y al administrador no les cambia nada.
const MOVIL_CLIENTE = MOVIL
const TACTIL_CLIENTE = { ':global(html[data-zona-cliente])': { minHeight: '44px' } }

// Oculto a la vista, pero no a los lectores de pantalla
const visuallyHidden = {
  position: 'absolute',
  width: '1px',
  height: '1px',
  margin: '-1px',
  padding: 0,
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  whiteSpace: 'nowrap',
  border: 0,
}

const useStyles = makeStyles({
  header: {
    position: 'sticky',
    top: 0,
    zIndex: 1100,
    width: '100%',
    maxWidth: 'none',
    backgroundColor: '#FFF8F1',
    borderBottom: '1px solid #F3D2BA',
    boxShadow: '0 2px 8px rgba(124, 45, 18, 0.08)',
    margin: '0 auto',
    boxSizing: 'border-box',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: tokens.spacingHorizontalM,
    padding: `${tokens.spacingVerticalL} ${tokens.spacingHorizontalL}`,
    [MOVIL]: {
      display: 'grid',
      gridTemplateColumns: 'max-content minmax(0, 1fr)',
      alignItems: 'center',
      columnGap: tokens.spacingHorizontalS,
      rowGap: 0,
      paddingTop: `calc(${tokens.spacingVerticalM} + env(safe-area-inset-top, 0px))`,
      paddingBottom: tokens.spacingVerticalS,
      paddingLeft: tokens.spacingHorizontalM,
      paddingRight: tokens.spacingHorizontalM,
    },
    [MOVIL_ESTRECHO]: {
      gridTemplateColumns: 'max-content minmax(0, 1fr)',
      columnGap: tokens.spacingHorizontalXS,
      paddingLeft: tokens.spacingHorizontalS,
      paddingRight: tokens.spacingHorizontalS,
    },
  },
  logo: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalS,
    flexShrink: 0,
    color: tokens.colorNeutralForeground1,
    textDecorationLine: 'none',
    fontSize: tokens.fontSizeBase500,
    fontWeight: tokens.fontWeightBold,
    ':hover': { color: tokens.colorBrandForeground1 },
  },
  logoIcon: {
    display: 'block',
    width: '34px',
    height: '34px',
    flexShrink: 0,
    objectFit: 'contain',
    [MOVIL_ESTRECHO]: { width: '28px', height: '28px' },
  },
  logoAccent: {
    color: tokens.colorBrandForeground1,
  },
  actions: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalS,
    minWidth: 0,
    [MEDIO]: { gap: tokens.spacingHorizontalXS },
  },
  // En móvil, la navegación del cliente queda a la derecha del logotipo en la misma fila.
  userActions: {
    [MOVIL]: {
      order: 0,
      justifySelf: 'stretch',
      width: '100%',
      minWidth: 0,
      flexWrap: 'nowrap',
      justifyContent: 'flex-end',
      gap: tokens.spacingHorizontalXXS,
      paddingBottom: 0,
    },
    [MOVIL_ESTRECHO]: {
      width: 'auto',
      minWidth: 0,
    },
  },
  clientNav: {
    [MOVIL_ESTRECHO]: {
      display: 'flex',
      flex: '0 1 auto',
      minWidth: 0,
    },
  },
  clientLinks: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalS,
    [MOVIL_ESTRECHO]: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'flex-end',
      gap: tokens.spacingHorizontalXXS,
      width: 'auto',
      paddingBottom: 0,
    },
  },
  clientProfile: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 0,
  },
  item: {
    flexShrink: 0,
    whiteSpace: 'nowrap',
  },
  // Solo el texto de los accesos con icono se esconde en el tamaño medio
  compactLabel: {
    [MEDIO]: visuallyHidden,
    [MOVIL]: visuallyHidden,
  },
  compactItem: {
    [MEDIO]: {
      minWidth: 'auto',
      paddingLeft: tokens.spacingHorizontalS,
      paddingRight: tokens.spacingHorizontalS,
    },
  },
  compactSignOut: {
    [MEDIO]: {
      minWidth: 'auto',
      paddingLeft: tokens.spacingHorizontalS,
      paddingRight: tokens.spacingHorizontalS,
    },
  },
  navAction: {
    minHeight: '40px',
    paddingLeft: tokens.spacingHorizontalM,
    paddingRight: tokens.spacingHorizontalM,
    [MOVIL_CLIENTE]: {
      ...TACTIL_CLIENTE,
      minWidth: '36px',
      paddingLeft: tokens.spacingHorizontalXXS,
      paddingRight: tokens.spacingHorizontalXXS,
    },
    borderRadius: tokens.borderRadiusCircular,
    color: '#713512',
    backgroundColor: 'transparent',
    border: '1px solid transparent',
    transitionProperty: 'background-color, color, border-color',
    transitionDuration: tokens.durationFaster,
    ':hover': {
      color: '#B54708',
      backgroundColor: '#FCE8D5',
    },
    ':active': {
      color: '#963B08',
      backgroundColor: '#F8D7B8',
    },
  },
  navActionActive: {
    color: '#A83F08',
    backgroundColor: '#FFF1E3',
    borderTopColor: '#F4D1B3',
    borderRightColor: '#F4D1B3',
    borderBottomColor: '#F4D1B3',
    borderLeftColor: '#F4D1B3',
    ':hover': {
      color: '#963B08',
      backgroundColor: '#FCE4CC',
      borderTopColor: '#EFAE79',
      borderRightColor: '#EFAE79',
      borderBottomColor: '#EFAE79',
      borderLeftColor: '#EFAE79',
    },
  },
  profileTrigger: {
    minHeight: '40px',
    paddingLeft: tokens.spacingHorizontalM,
    paddingRight: tokens.spacingHorizontalM,
    [MOVIL_CLIENTE]: {
      ...TACTIL_CLIENTE,
      width: '44px',
      minWidth: '44px',
      maxWidth: '44px',
      paddingLeft: 0,
      paddingRight: 0,
      justifyContent: 'center',
    },
    borderRadius: tokens.borderRadiusCircular,
    color: '#713512',
    backgroundColor: 'transparent',
    border: '1px solid transparent',
    ':hover': {
      color: '#A83F08',
      backgroundColor: '#FCE4CC',
    },
  },
  profileTriggerActive: {
    color: '#A83F08',
    backgroundColor: '#FFF1E3',
    borderTopColor: '#F4D1B3',
    borderRightColor: '#F4D1B3',
    borderBottomColor: '#F4D1B3',
    borderLeftColor: '#F4D1B3',
    ':hover': {
      backgroundColor: '#FCE4CC',
      borderTopColor: '#EFAE79',
      borderRightColor: '#EFAE79',
      borderBottomColor: '#EFAE79',
      borderLeftColor: '#EFAE79',
    },
  },
  premiumPersonIcon: {
    position: 'relative',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Campanita de las alertas (AB#531): solo icono, con el número de alertas sin leer encima
  bell: {
    overflow: 'visible',
    minWidth: 'auto',
    paddingLeft: tokens.spacingHorizontalS,
    paddingRight: tokens.spacingHorizontalS,
  },
  bellWrapper: { display: 'inline-flex' },
  // Desplegable de la campanita (AB#530)
  alertsSurface: {
    position: 'fixed',
    top: '72px',
    left: 'auto',
    right: tokens.spacingHorizontalL,
    margin: 0,
    padding: 0,
    maxWidth: 'none',
    [MOVIL]: {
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
    '@media (prefers-reduced-motion: reduce)': { animationName: 'none' },
  },
  bellIcon: {
    position: 'relative',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bellBadge: {
    position: 'absolute',
    top: '-8px',
    right: '-10px',
    boxShadow: `0 0 0 1.5px ${tokens.colorNeutralBackground1}`,
  },
  // Al iniciar sesión con alertas sin leer, la campanita suena.
  bellRinging: {
    color: '#B54708',
    transformOrigin: '50% 15%',
    animationName: {
      '0%': { transform: 'rotate(0deg)' },
      '15%': { transform: 'rotate(16deg)' },
      '30%': { transform: 'rotate(-14deg)' },
      '45%': { transform: 'rotate(10deg)' },
      '60%': { transform: 'rotate(-8deg)' },
      '75%': { transform: 'rotate(4deg)' },
      '100%': { transform: 'rotate(0deg)' },
    },
    animationDuration: '900ms',
    animationDelay: '250ms',
    animationIterationCount: 2,
    animationTimingFunction: 'ease-in-out',
    '@media (prefers-reduced-motion: reduce)': { animationName: 'none' },
  },
  bellBadgePulse: {
    animationName: {
      '0%': { transform: 'scale(1)' },
      '50%': { transform: 'scale(1.3)' },
      '100%': { transform: 'scale(1)' },
    },
    animationDuration: '600ms',
    animationDelay: '250ms',
    animationIterationCount: 3,
    '@media (prefers-reduced-motion: reduce)': { animationName: 'none' },
  },
  srOnly: visuallyHidden,
  premiumCrown: {
    width: '20px',
    height: '20px',
    color: '#B54708',
    strokeWidth: '1.5px',
  },
  accountMenu: {
    minWidth: '230px',
    padding: tokens.spacingVerticalXS,
    backgroundColor: '#FFFCF8',
    border: '1px solid #F1D5BF',
    borderRadius: tokens.borderRadiusXLarge,
    boxShadow: '0 10px 28px rgba(124, 45, 18, 0.16)',
  },
  accountMenuList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '3px',
  },
  accountMenuItem: {
    minHeight: '40px',
    [MOVIL_CLIENTE]: TACTIL_CLIENTE,
    paddingLeft: tokens.spacingHorizontalM,
    paddingRight: tokens.spacingHorizontalM,
    borderRadius: tokens.borderRadiusMedium,
    color: '#65432F',
    ':hover': {
      color: '#9A4514',
      backgroundColor: '#FCEBDD',
    },
    ':focus': {
      backgroundColor: '#FCEBDD',
    },
  },
  signOutMenuItem: {
    marginTop: tokens.spacingVerticalXS,
    borderTop: '1px solid #F1D5BF',
    borderRadius: tokens.borderRadiusMedium,
    color: '#B42318',
    ':hover': {
      color: '#912018',
      backgroundColor: '#FEE4E2',
    },
    ':focus': {
      color: '#912018',
      backgroundColor: '#FEE4E2',
    },
    '& svg': {
      color: '#B42318',
    },
  },
})

// Un acceso de la cabecera: icono y texto.
function NavLink({ to, icon, compact = false, children }) {
  const styles = useStyles()
  const { pathname } = useLocation()
  const active = pathname === to

  return (
    <LinkButton
      to={to}
      appearance="subtle"
      icon={icon}
      title={compact ? children : undefined}
      className={mergeClasses(
        styles.item,
        styles.navAction,
        active && styles.navActionActive,
        compact && styles.compactItem,
      )}
      aria-current={active ? 'page' : undefined}
    >
      <span className={compact ? styles.compactLabel : undefined}>{children}</span>
    </LinkButton>
  )
}

NavLink.propTypes = {
  to: PropTypes.string.isRequired,
  icon: PropTypes.element,
  compact: PropTypes.bool,
  children: PropTypes.string.isRequired,
}

function GuestActions() {
  return (
    <>
      <LinkButton to={PATHS.LOGIN} appearance="subtle">
        Iniciar sesión
      </LinkButton>
      <LinkButton to={PATHS.REGISTER} appearance="primary" icon={<PersonAdd20Regular />}>
        Registrarse
      </LinkButton>
    </>
  )
}

function PremiumAwarePersonIcon() {
  const { data: profile, retry } = useApiQuery(getProfile)
  const styles = useStyles()

  useEffect(() => {
    const actualizarPerfil = () => retry()
    window.addEventListener(PREMIUM_STATUS_CHANGED, actualizarPerfil)

    return () => window.removeEventListener(PREMIUM_STATUS_CHANGED, actualizarPerfil)
  }, [retry])

  return (
    <span className={styles.premiumPersonIcon}>
      {profile?.tipoCliente === 'PREMIUM' ? (
        <Crown20Regular
          className={styles.premiumCrown}
          aria-hidden="true"
          data-testid="premium-crown"
        />
      ) : (
        <Person20Regular aria-hidden="true" data-testid="standard-person-icon" />
      )}
    </span>
  )
}

// Campanita de las alertas (AB#531).
function AlertsBell() {
  const styles = useStyles()
  const { pathname } = useLocation()
  const { sinLeer } = useAlerts()
  const sonando = useAvisoTrasIniciarSesion()
  const descripcion = useId()
  const idPanel = useId()

  const [openPath, setOpenPath] = useState(null)
  const abierto = openPath === pathname
  const boton = useRef(null)
  const active = pathname === PATHS.ALERTS

  const cerrar = (devolverFoco) => {
    setOpenPath(null)

    if (devolverFoco) {
      boton.current?.focus()
    }
  }

  // Si se abre el carrito, la campanita se cierra, y al revés.
  useDesplegableUnico('alertas', abierto, () => setOpenPath(null))

  useEffect(() => {
    if (!abierto) return undefined

    const handleKeyDown = (evento) => {
      if (evento.key === 'Escape') {
        setOpenPath(null)
        boton.current?.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [abierto])

  return (
    <>
      <span className={styles.bellWrapper}>
        <Button
          ref={boton}
          appearance="subtle"
          onClick={() => setOpenPath(abierto ? null : pathname)}
          aria-haspopup="dialog"
          aria-expanded={abierto}
          aria-controls={abierto ? idPanel : undefined}
          icon={
            <span className={styles.bellIcon} data-sonando={sonando ? 'true' : undefined}>
              <Alert20Regular
                aria-hidden="true"
                className={sonando ? styles.bellRinging : undefined}
              />
              {sinLeer > 0 && (
                <CounterBadge
                  count={sinLeer}
                  overflowCount={9}
                  size="small"
                  color="danger"
                  className={mergeClasses(
                    styles.bellBadge,
                    sonando && styles.bellBadgePulse,
                  )}
                  aria-hidden="true"
                  data-testid="contador-alertas"
                />
              )}
            </span>
          }
          aria-label="Mis alertas"
          title="Mis alertas"
          className={mergeClasses(
            styles.item,
            styles.navAction,
            styles.bell,
            (active || abierto) && styles.navActionActive,
          )}
          aria-describedby={sinLeer > 0 ? descripcion : undefined}
        >
          <span className={styles.compactLabel}>Mis alertas</span>
        </Button>

        {abierto && (
          <dialog
            id={idPanel}
            open
            aria-label="Alertas"
            className={styles.alertsSurface}
          >
            <AlertsPanel onCerrar={cerrar} />
          </dialog>
        )}
      </span>

      {sinLeer > 0 && (
        <span id={descripcion} className={styles.srOnly}>
          {textoSinLeer(sinLeer)}
        </span>
      )}
    </>
  )
}

function ClientMenu({ compact, onSignOut, disabled }) {
  const styles = useStyles()
  const navigate = useNavigate()
  const { pathname } = useLocation()

  // «Mis alertas» ya no está en el menú: se llega por la campanita de la cabecera (AB#531).
  const profileSectionActive = [
    PATHS.FAVORITES,
    PATHS.WISHLIST,
    PATHS.ORDERS,
    PATHS.INCIDENTS,
    PATHS.PROFILE,
  ].includes(pathname)

  // Se almacenan referencias a los componentes, no elementos JSX dentro del array.
  const enlaces = [
    { to: PATHS.FAVORITES, Icon: Heart20Regular, label: 'Favoritos' },
    { to: PATHS.WISHLIST, Icon: Bookmark20Regular, label: 'Listas de deseos' },
    { to: PATHS.ORDERS, Icon: Receipt20Regular, label: 'Mis pedidos' },
    { to: PATHS.INCIDENTS, Icon: ChatWarning20Regular, label: 'Incidencias' },
    { to: PATHS.PROFILE, Icon: Person20Regular, label: 'Mi perfil' },
  ]

  return (
    <Menu positioning="below-end">
      <MenuTrigger>
        <Button
          appearance="subtle"
          icon={<PremiumAwarePersonIcon />}
          title={compact ? 'Mi perfil' : undefined}
          className={mergeClasses(
            styles.item,
            styles.profileTrigger,
            profileSectionActive && styles.profileTriggerActive,
            compact && styles.compactItem,
          )}
          aria-current={profileSectionActive ? 'page' : undefined}
        >
          <span className={compact ? styles.compactLabel : undefined}>Mi perfil</span>
        </Button>
      </MenuTrigger>

      <MenuPopover className={styles.accountMenu}>
        <MenuList className={styles.accountMenuList}>
          {enlaces.map(({ to, Icon, label }) => (
            <MenuItem
              key={to}
              className={styles.accountMenuItem}
              icon={<Icon />}
              onClick={() => navigate(to)}
            >
              {label}
            </MenuItem>
          ))}

          <MenuItem
            className={mergeClasses(styles.accountMenuItem, styles.signOutMenuItem)}
            icon={<ArrowExit20Regular />}
            disabled={disabled}
            onClick={onSignOut}
          >
            Cerrar sesión
          </MenuItem>
        </MenuList>
      </MenuPopover>
    </Menu>
  )
}

ClientMenu.propTypes = {
  compact: PropTypes.bool.isRequired,
  onSignOut: PropTypes.func.isRequired,
  disabled: PropTypes.bool.isRequired,
}

function UserActions({ rol, onSignOut, disabled }) {
  const styles = useStyles()
  const esCliente = rol === ROLES.CLIENTE

  // En tamaño medio todos los roles compactan los enlaces.
  const compact = true

  return (
    <>
      {rol === ROLES.ADMIN && (
        <NavLink to={PATHS.ADMIN} icon={<Grid20Regular />} compact={compact}>
          Panel de control
        </NavLink>
      )}

      {rol === ROLES.VENDEDOR && (
        <>
          <NavLink to={PATHS.SELLER_PRODUCTS} icon={<BoxMultiple20Regular />} compact={compact}>
            Mis productos
          </NavLink>

          <NavLink to={PATHS.SELLER_ORDERS} icon={<Receipt20Regular />} compact={compact}>
            Mis pedidos
          </NavLink>

          <NavLink
            to={PATHS.SELLER_STATISTICS}
            icon={<DataBarVertical20Regular />}
            compact={compact}
          >
            Mis estadísticas
          </NavLink>
        </>
      )}

      {esCliente && (
        <div className={styles.clientLinks}>
          <CartWidget />
          <AlertsBell />
          <div className={styles.clientProfile}>
            <ClientMenu
              compact={compact}
              onSignOut={onSignOut}
              disabled={disabled}
            />
          </div>
        </div>
      )}

      {rol === ROLES.VENDEDOR && (
        <NavLink to={PATHS.INCIDENTS} icon={<ChatWarning20Regular />} compact={compact}>
          Incidencias
        </NavLink>
      )}

      {rol === ROLES.VENDEDOR && (
        <NavLink to={PATHS.PROFILE} icon={<Person20Regular />} compact={compact}>
          Mi perfil
        </NavLink>
      )}



      {!esCliente && (
        <Button
          appearance="primary"
          icon={<ArrowExit20Regular />}
          onClick={onSignOut}
          disabled={disabled}
          className={styles.compactSignOut}
          title={compact ? 'Cerrar sesión' : undefined}
        >
          <span className={compact ? styles.compactLabel : undefined}>Cerrar sesión</span>
        </Button>
      )}
    </>
  )
}

UserActions.propTypes = {
  rol: PropTypes.string.isRequired,
  onSignOut: PropTypes.func.isRequired,
  disabled: PropTypes.bool.isRequired,
}

export default function AppHeader() {
  const styles = useStyles()
  const navigate = useNavigate()
  const { user, loading, signOut } = useAuth()
  const [signingOut, setSigningOut] = useState(false)

  // Tras cerrar sesión se vuelve al login, que avisa de que se ha cerrado (HU43).
  const handleSignOut = async () => {
    setSigningOut(true)
    await signOut()
    setSigningOut(false)
    navigate(PATHS.LOGIN)
  }

  return (
    <header className={styles.header}>
      {/* Con sesión, el logotipo lleva al inicio del rol; sin sesión, a la home (HU30). */}
      <Link
        to={user ? getHomePath(user.rol) : PATHS.HOME}
        className={styles.logo}
        aria-label="ESIBuy"
      >
        <img
          src="/images/esibuy-cart-icon.svg"
          alt=""
          aria-hidden="true"
          className={styles.logoIcon}
        />
        <span>
          ESI<span className={styles.logoAccent}>Buy</span>
        </span>
      </Link>

      <nav
        className={mergeClasses(
          styles.actions,
          user && styles.userActions,
          user?.rol === ROLES.CLIENTE && styles.clientNav,
        )}
        aria-label="Cuenta"
      >
        {!loading && (
          user
            ? (
              <UserActions
                rol={user.rol}
                onSignOut={handleSignOut}
                disabled={signingOut}
              />
            )
            : <GuestActions />
        )}
      </nav>

      {/* Alertas sin leer al iniciar sesión (AB#529). */}
      {user?.rol === ROLES.CLIENTE && <AlertsLoginNotice />}
    </header>
  )
}

UserActions.propTypes = {
  rol: PropTypes.string.isRequired,
  onSignOut: PropTypes.func.isRequired,
  disabled: PropTypes.bool.isRequired,
}
