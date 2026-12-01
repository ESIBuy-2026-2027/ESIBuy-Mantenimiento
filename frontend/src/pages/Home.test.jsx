import { describe, it, expect } from 'vitest'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AuthContext } from '../auth/AuthContext'
import { renderWithProviders } from '../test/utils'
import Home from './Home'

function renderHome(user = null) {
  return renderWithProviders(
    <AuthContext.Provider value={{ user, loading: false, signIn: () => {}, signOut: () => {} }}>
      <Home />
    </AuthContext.Provider>
  )
}

describe('Home', () => {
  it('home_alRenderizar_muestraLaPresentacionPrincipal', () => {
    renderHome()

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/bienvenido a esibuy/i)
    expect(screen.getByText(/el marketplace donde encontrarás productos de calidad/i)).toBeInTheDocument()
    expect(screen.getByRole('img', { name: /ilustración de un portátil/i })).toHaveAttribute(
      'src',
      '/images/esibuy-home-illustration.png',
    )
  })

  it('home_sinSesion_muestraAccesoYRegistro', () => {
    renderHome()

    expect(screen.getByRole('link', { name: /iniciar sesión/i })).toHaveAttribute('href', '/login')
    expect(screen.getByRole('link', { name: /crear cuenta/i })).toHaveAttribute('href', '/register')
  })

  it('home_conSesion_noOfreceCrearOtraCuenta', () => {
    renderHome({ id: 'u-3', nombre: 'Carla', rol: 'CLIENTE' })

    expect(screen.queryByRole('link', { name: /crear cuenta/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /iniciar sesión/i })).not.toBeInTheDocument()
  })

  it('home_alRenderizar_muestraLasVentajasPrincipales', () => {
    renderHome()

    expect(screen.getByText('Compras seguras')).toBeInTheDocument()
    expect(screen.getByText('Seguimiento de pedidos')).toBeInTheDocument()
    expect(screen.getByText('Gran variedad')).toBeInTheDocument()
  })

  it('home_alCambiarAlRankingDeVentas_muestraLosProductosMasVendidos', async () => {
    const user = userEvent.setup()
    renderHome()

    const mejorValorados = await screen.findByRole('button', { name: /top 10 mejor valorados/i })
    const masVendidos = screen.getByRole('button', { name: /top 10 más vendidos/i })

    expect(mejorValorados).toHaveAttribute('aria-pressed', 'true')
    await user.click(masVendidos)

    expect(masVendidos).toHaveAttribute('aria-pressed', 'true')
    const ranking = screen.getByRole('list', { name: 'Top 10 más vendidos' })
    expect(await within(ranking).findByText('12 vendidas')).toBeInTheDocument()
    expect(within(ranking).getByText('Auriculares inalámbricos')).toBeInTheDocument()
  })

  // b9f2e17f quitó el enlace «Ver catálogo» de la portada (decisión del equipo)
  it('home_alRenderizar_noMuestraElAccesoAlCatalogo', () => {
    renderHome()

    expect(screen.queryByRole('link', { name: /ver catálogo/i })).not.toBeInTheDocument()
  })

  it('home_sinSesion_noMuestraLaLlamadaFinalARegistro', () => {
    renderHome()

    expect(screen.queryByText('Encuentra algo que te guste.')).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /crear mi cuenta/i })).not.toBeInTheDocument()
  })
})
