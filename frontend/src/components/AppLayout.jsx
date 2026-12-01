import { useEffect } from 'react'
import { makeStyles, tokens } from '@fluentui/react-components'
import { Outlet, useLocation } from 'react-router-dom'
import { ROLES } from '../auth/roles'
import { useAuth } from '../auth/useAuth'
import AlertsProvider from '../features/alerts/AlertsProvider'
import CartProvider from '../features/cart/CartProvider'
import { useEsMovil } from '../hooks/useEsMovil'
import { useGestoAtras } from '../hooks/useGestoAtras'
import { PATHS } from '../routes/paths'
import AppHeader from './AppHeader'

const useStyles = makeStyles({
  page: {
    minHeight: '100vh',
    display: 'flex',
    flexDirection: 'column',
    backgroundImage: `linear-gradient(180deg, ${tokens.colorBrandBackground2} 0%, ${tokens.colorNeutralBackground1} 55%)`,
  },
})

export default function AppLayout() {
  const styles = useStyles()
  const { pathname } = useLocation()
  const isRegisterPage = pathname === PATHS.REGISTER
  const isHomePage = pathname === PATHS.HOME
  const { user } = useAuth()
  const esMovil = useEsMovil()

  const esCliente = user?.rol === ROLES.CLIENTE

  // Deslizar a la derecha para volver atrás: solo el cliente y solo en el móvil (en escritorio, como siempre)
  useGestoAtras(esMovil && esCliente)

  // Marca la zona del cliente en <html> para los objetivos táctiles de 44 px del móvil (index.css). Va en <html> y no en
  // la página porque los diálogos, cajones y menús de Fluent se pintan fuera de ella.
  useEffect(() => {
    if (!esCliente) return undefined
    document.documentElement.dataset.zonaCliente = ''
    return () => {
      delete document.documentElement.dataset.zonaCliente
    }
  }, [esCliente])

  return (
    <CartProvider>
      <AlertsProvider>
        <div className={styles.page}>
          {!isRegisterPage && !isHomePage && <AppHeader />}
          <Outlet />
        </div>
      </AlertsProvider>
    </CartProvider>
  )
}
