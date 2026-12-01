import { afterEach, describe, it, expect, vi } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { server } from '../mocks/server'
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

describe('Home: imágenes de los tops', () => {
  const SUBIDA = '/api/product-images/0123456789abcdef01234567'

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  const imagenesDeLaBanda = () =>
    [...document.querySelectorAll('section[aria-label="Los mejor valorados en movimiento"] img')].map((imagen) =>
      imagen.getAttribute('src'),
    )

  it('imagenes-tops: las imágenes subidas se piden al backend y un producto sin imagen sale con la de reserva', async () => {
    // Como en la app de Android: el backend está en otra dirección (VITE_API_URL)
    vi.stubEnv('VITE_API_URL', 'https://api.esibuy.test')
    server.use(
      http.get('/api/products/featured', () =>
        HttpResponse.json([
          { id: 'p-a', nombre: 'Con imagen subida', imagen: SUBIDA, valoracion: 4.8 },
          { id: 'p-b', nombre: 'Sin imagen', imagen: '', valoracion: 4.5 },
          { id: 'p-c', nombre: 'Con imagen externa', imagen: 'https://tienda.test/c.png', valoracion: 4.1 },
        ]),
      ),
    )
    renderHome()

    const ranking = await screen.findByRole('list', { name: 'Top 10 mejor valorados' })
    expect(within(ranking).getByText('Sin imagen')).toBeInTheDocument()
    await waitFor(() => expect(imagenesDeLaBanda().length).toBeGreaterThan(0))

    const direcciones = new Set(imagenesDeLaBanda())
    expect(direcciones).toContain(`https://api.esibuy.test${SUBIDA}`)
    expect(direcciones).toContain('https://tienda.test/c.png')
    expect(direcciones).not.toContain(SUBIDA)
    expect([...direcciones].some((direccion) => direccion.startsWith('data:image/svg+xml'))).toBe(true)
  })
})
