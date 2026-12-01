import { describe, it, expect } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { RouterProvider, createMemoryRouter } from 'react-router-dom'
import { FluentProvider, tokens, webLightTheme } from '@fluentui/react-components'
import AuthProvider from '../auth/AuthProvider'
import { server } from '../mocks/server'
import LoginPage from '../pages/LoginPage'
import { abrirSesionPorApi, renderApp } from '../test/renderApp'
import { espiarFetch, peticionesAtendidas } from '../test/utils'
import LocationProbe from '../test/LocationProbe'
import AppHeader from './AppHeader'

const esperarRuta = (ruta) =>
  waitFor(() => expect(screen.getByTestId('ruta-actual')).toHaveTextContent(new RegExp(`^${ruta}$`)))

// La portada y el registro no llevan cabecera y el resto de vistas piden sesión, así que en la aplicación un invitado
// apenas la ve. Los casos sin sesión montan la cabecera sola, con el login detrás de «Iniciar sesión»: si se buscara
// en la portada, «Iniciar sesión» sería el botón de la propia portada y no el de la cabecera.
function renderCabeceraDeInvitado() {
  const router = createMemoryRouter(
    [
      { path: '/login', element: <LoginPage /> },
      {
        path: '*',
        element: (
          <>
            <AppHeader />
            <LocationProbe />
          </>
        ),
      },
    ],
    { initialEntries: ['/'] },
  )
  return render(
    <FluentProvider theme={webLightTheme}>
      <AuthProvider>
        <RouterProvider router={router} />
      </AuthProvider>
    </FluentProvider>,
  )
}

// Cierra la sesión desde la zona del rol con el botón de la cabecera y comprueba lo que pide la HU43: se avisa al
// servidor, se vuelve al login con un aviso y la zona deja de ser accesible (también tras volver a cargar la página).
async function cerrarSesionDesdeSuZona(email, zona) {
  const user = userEvent.setup()
  const cierres = []
  server.events.on('request:start', ({ request }) => {
    if (request.method === 'POST' && new URL(request.url).pathname === '/api/auth/logout') cierres.push(request)
  })
  await abrirSesionPorApi(email)
  const { unmount } = renderApp(zona)

  try {
    if (email === 'cliente@esibuy.test') {
      await user.click(await screen.findByRole('button', { name: 'Mi perfil' }))
      await user.click(await screen.findByRole('menuitem', { name: /cerrar sesión/i }))
    } else {
      await user.click(await screen.findByRole('button', { name: /cerrar sesión/i }))
    }

    await esperarRuta('/login')
    expect(await screen.findByText('Has cerrado sesión.')).toBeInTheDocument()
    expect(cierres).toHaveLength(1)
  } finally {
    server.events.removeAllListeners()
  }

  unmount()
  renderApp(zona)
  await esperarRuta('/login')
}

describe('AppHeader', () => {
  it('appHeader_sinSesion_muestraIniciarSesionYRegistrarse', async () => {
    renderCabeceraDeInvitado()

    expect(await screen.findByRole('link', { name: /iniciar sesión/i })).toHaveAttribute('href', '/login')
    expect(screen.getByRole('link', { name: /registrarse/i })).toHaveAttribute('href', '/register')
    expect(screen.queryByRole('button', { name: /cerrar sesión/i })).not.toBeInTheDocument()
  })

  it('appHeader_mientrasComprueba_laSesionNoMuestraNingunBoton', async () => {
    const { unmount } = renderCabeceraDeInvitado()

    expect(screen.queryByRole('link', { name: /iniciar sesión/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /registrarse/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    // La comprobación termina dentro del test, para que no siga en marcha después
    expect(await screen.findByRole('link', { name: /iniciar sesión/i })).toBeInTheDocument()
    unmount()

    // Si se abandona la página antes de la respuesta, sin sesión o con ella, no se pinta nada después
    for (const email of [null, 'cliente@esibuy.test']) {
      if (email) await abrirSesionPorApi(email)
      const peticiones = espiarFetch()
      renderCabeceraDeInvitado().unmount()
      await peticionesAtendidas(peticiones)
      expect(screen.queryByRole('banner')).not.toBeInTheDocument()
    }
  })

  it('appHeader_enlacesDeInvitado_recibenFocoConTeclado', async () => {
    const user = userEvent.setup()
    renderCabeceraDeInvitado()
    const loginLink = await screen.findByRole('link', { name: /iniciar sesión/i })
    const registerLink = screen.getByRole('link', { name: /registrarse/i })

    await user.tab()
    expect(screen.getByRole('link', { name: 'ESIBuy' })).toHaveFocus()
    await user.tab()
    expect(loginLink).toHaveFocus()
    await user.tab()
    expect(registerLink).toHaveFocus()
  })

  it('appHeader_alHacerClicEnIniciarSesion_navegaAlLogin', async () => {
    const user = userEvent.setup()
    renderCabeceraDeInvitado()

    await user.click(await screen.findByRole('link', { name: /iniciar sesión/i }))

    expect(await screen.findByRole('heading', { level: 2, name: /iniciar sesión/i })).toBeInTheDocument()
  })

  it('appHeader_conSesion_muestraCerrarSesionYOcultaIniciarSesionYRegistrarse', async () => {
    await abrirSesionPorApi('cliente@esibuy.test')
    renderApp('/products')

    await userEvent.click(await screen.findByRole('button', { name: 'Mi perfil' }))
    expect(await screen.findByRole('menuitem', { name: /cerrar sesión/i })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /cerrar sesión/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /iniciar sesión/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /registrarse/i })).not.toBeInTheDocument()
  })

  it('appHeader_enPaginaDeRolVacia_sigueMostrandoCerrarSesion', async () => {
    await abrirSesionPorApi('admin@esibuy.test')
    renderApp('/admin')

    expect(await screen.findByRole('button', { name: /cerrar sesión/i })).toBeInTheDocument()
  })

  it('HU43-CP04: el cliente cierra sesión desde su zona, vuelve al login con un aviso y ya no puede entrar', async () => {
    await cerrarSesionDesdeSuZona('cliente@esibuy.test', '/products')

    // Tras volver a cargar la página, la zona sigue cerrada: se queda en el login.
    expect(screen.getByTestId('ruta-actual')).toHaveTextContent(/^\/login$/)
  })

  it('HU43-CP05: el vendedor cierra sesión desde su zona, vuelve al login con un aviso y ya no puede entrar', async () => {
    await cerrarSesionDesdeSuZona('vendedor@esibuy.test', '/seller/products')

    // Tras volver a cargar la página, la zona sigue cerrada: se queda en el login.
    expect(screen.getByTestId('ruta-actual')).toHaveTextContent(/^\/login$/)
  })

  it('HU43-CP06: el administrador cierra sesión desde su panel, vuelve al login con un aviso y ya no puede entrar', async () => {
    await cerrarSesionDesdeSuZona('admin@esibuy.test', '/admin')

    // Tras volver a cargar la página, la zona sigue cerrada: se queda en el login.
    expect(screen.getByTestId('ruta-actual')).toHaveTextContent(/^\/login$/)
  })

  it('HU43-CP08: si el servidor falla al cerrar sesión, la sesión del navegador se cierra igualmente', async () => {
    const user = userEvent.setup()
    server.use(http.post('/api/auth/logout', () => new HttpResponse(null, { status: 500 })))
    await abrirSesionPorApi('cliente@esibuy.test')
    renderApp('/products')

    await user.click(await screen.findByRole('button', { name: 'Mi perfil' }))
    await user.click(await screen.findByRole('menuitem', { name: /cerrar sesión/i }))

    await esperarRuta('/login')
    expect(await screen.findByText('Has cerrado sesión.')).toBeInTheDocument()
  })

  it('appHeader_conSesionDeAdmin_muestraLaOpcionPanelDeControl', async () => {
    await abrirSesionPorApi('admin@esibuy.test')
    renderApp('/admin')

    expect(await screen.findByRole('link', { name: /panel de control/i })).toHaveAttribute('href', '/admin')
  })

  it('appHeader_conSesionDeCliente_noMuestraLaOpcionPanelDeControl', async () => {
    await abrirSesionPorApi('cliente@esibuy.test')
    renderApp('/products')

    await screen.findByRole('button', { name: 'Mi perfil' })
    expect(screen.queryByRole('link', { name: /panel de control/i })).not.toBeInTheDocument()
  })

  it('appHeader_clientePremium_muestraUnaCoronaEnElAccesoDePerfil', async () => {
    await abrirSesionPorApi('cliente@esibuy.test')
    renderApp('/products')

    const perfil = await screen.findByRole('button', { name: 'Mi perfil' })
    expect(await within(perfil).findByTestId('premium-crown')).toBeInTheDocument()
  })

  it('appHeader_clienteEstandar_noMuestraLaCoronaPremium', async () => {
    await abrirSesionPorApi('nuevo@esibuy.test')
    const peticiones = espiarFetch()
    renderApp('/products')

    const perfil = await screen.findByRole('button', { name: 'Mi perfil' })
    // Con el perfil ya cargado: antes de que llegue tampoco hay corona
    await peticionesAtendidas(peticiones)
    expect(within(perfil).queryByTestId('premium-crown')).not.toBeInTheDocument()
    expect(within(perfil).getByTestId('standard-person-icon')).toBeInTheDocument()
  })

  it('appHeader_conSesionDeCliente_dejaCarritoYAlertasEnCabeceraYSusAccesosEnElMenuDePerfil', async () => {
    const user = userEvent.setup()
    await abrirSesionPorApi('cliente@esibuy.test')
    renderApp('/products')

    const nav = await screen.findByRole('navigation', { name: 'Cuenta' })
    const carrito = await within(nav).findByRole('button', { name: 'Carrito, vacío' })
    const alertas = within(nav).getByRole('button', { name: 'Mis alertas' })
    const perfil = within(nav).getByRole('button', { name: 'Mi perfil' })
    expect(carrito.compareDocumentPosition(alertas) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(alertas.compareDocumentPosition(perfil) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(within(nav).queryByRole('link', { name: 'Favoritos' })).not.toBeInTheDocument()
    expect(within(nav).queryByRole('link', { name: 'Listas de deseos' })).not.toBeInTheDocument()
    await user.click(within(nav).getByRole('button', { name: 'Mi perfil' }))

    const menu = within(await screen.findByRole('menu'))
    const accesos = ['Favoritos', 'Listas de deseos', 'Mis pedidos', 'Incidencias', 'Mi perfil']
    for (const nombre of accesos) {
      expect(menu.getByRole('menuitem', { name: nombre })).toBeInTheDocument()
    }
    for (const nombre of ['Premium', 'Métodos de pago', 'Direcciones']) {
      expect(menu.queryByRole('menuitem', { name: nombre })).not.toBeInTheDocument()
    }
    expect(within(nav).getByRole('button', { name: 'Carrito, vacío' })).toBeInTheDocument()
    expect(menu.getByRole('menuitem', { name: 'Cerrar sesión' })).toBeInTheDocument()
    expect(within(nav).queryByRole('button', { name: 'Cerrar sesión' })).not.toBeInTheDocument()
  })

  it('appHeader_conSesionDeVendedor_susAccesosSeCompactanEnTamañoMedio', async () => {
    await abrirSesionPorApi('vendedor@esibuy.test')
    renderApp('/seller/products')

    const nav = await screen.findByRole('navigation', { name: 'Cuenta' })
    for (const nombre of ['Mis productos', 'Mis pedidos', 'Mis estadísticas', 'Incidencias', 'Mi perfil']) {
      expect(await within(nav).findByRole('link', { name: nombre })).toHaveAttribute('title', nombre)
    }
    expect(within(nav).getByRole('button', { name: 'Cerrar sesión' })).toHaveAttribute('title', 'Cerrar sesión')
  })

  it('appHeader_conSesionDeVendedor_noMuestraLaOpcionPanelDeControl', async () => {
    await abrirSesionPorApi('vendedor@esibuy.test')
    renderApp('/seller/products')

    await screen.findByRole('button', { name: /cerrar sesión/i })
    expect(screen.queryByRole('link', { name: /panel de control/i })).not.toBeInTheDocument()
  })

  it('appHeader_sinSesion_noMuestraLaOpcionPanelDeControl', async () => {
    renderCabeceraDeInvitado()

    await screen.findByRole('link', { name: /iniciar sesión/i })
    expect(screen.queryByRole('link', { name: /panel de control/i })).not.toBeInTheDocument()
  })

  it('appHeader_alPulsarPanelDeControl_navegaAlPanelDeAdmin', async () => {
    const user = userEvent.setup()
    await abrirSesionPorApi('admin@esibuy.test')
    renderApp('/admin/users')

    await user.click(await screen.findByRole('link', { name: /panel de control/i }))
    await esperarRuta('/admin')

    expect(await screen.findByRole('heading', { level: 1, name: /panel de control/i })).toBeInTheDocument()
  })

  it('loginPage_noMuestraLaCabeceraDeLaAplicacion', async () => {
    renderApp('/login')

    expect(await screen.findByRole('heading', { level: 2, name: /iniciar sesión/i })).toBeInTheDocument()
    expect(screen.queryByRole('navigation', { name: /cuenta/i })).not.toBeInTheDocument()
  })

  // Fallos de la demo del Sprint 1: el vendedor no tenía acceso a sus productos desde el menú
  it('HU15-CP04: con sesión de vendedor muestra el enlace a sus productos', async () => {
    await abrirSesionPorApi('vendedor@esibuy.test')
    renderApp('/seller/products')

    const enlace = await screen.findByRole('link', { name: /mis productos/i })
    expect(enlace).toHaveAttribute('href', '/seller/products')
  })

  it('HU15-CP04: con sesión de cliente no muestra el enlace a los productos del vendedor', async () => {
    await abrirSesionPorApi('cliente@esibuy.test')
    renderApp('/products')

    await screen.findByRole('button', { name: 'Mi perfil' })
    expect(screen.queryByRole('link', { name: /mis productos/i })).not.toBeInTheDocument()
  })

  it('maquetacion-pedidos-vendedor: el vendedor tiene el enlace a su panel de pedidos', async () => {
    const user = userEvent.setup()
    await abrirSesionPorApi('vendedor@esibuy.test')
    renderApp('/seller/products')

    await user.click(await screen.findByRole('link', { name: /mis pedidos/i }))

    expect(await screen.findByRole('heading', { level: 1, name: /gestión de pedidos/i })).toBeInTheDocument()
    await waitFor(() => expect(screen.getByTestId('ruta-actual')).toHaveTextContent(/^\/seller\/orders$/))
  })

  it('maquetacion-pedidos-vendedor: el cliente conserva su propio enlace a Mis pedidos', async () => {
    const user = userEvent.setup()
    await abrirSesionPorApi('cliente@esibuy.test')
    renderApp('/products')

    await user.click(await screen.findByRole('button', { name: /mi perfil/i }))
    expect(await screen.findByRole('menuitem', { name: /mis pedidos/i })).toBeInTheDocument()
  })

  it('HU4-CP11: el cliente y el vendedor tienen el enlace a su perfil', async () => {
    const user = userEvent.setup()
    await abrirSesionPorApi('cliente@esibuy.test')
    const { unmount } = renderApp('/products')
    await user.click(await screen.findByRole('button', { name: /mi perfil/i }))
    expect(await screen.findByRole('menuitem', { name: /mi perfil/i })).toBeInTheDocument()
    unmount()

    await abrirSesionPorApi('vendedor@esibuy.test')
    renderApp('/seller/products')
    expect(await screen.findByRole('link', { name: /mi perfil/i })).toHaveAttribute('href', '/profile')
  })

  it('HU4-CP11: el administrador no tiene el enlace al perfil', async () => {
    await abrirSesionPorApi('admin@esibuy.test')
    renderApp('/admin')

    await screen.findByRole('button', { name: /cerrar sesión/i })
    expect(screen.queryByRole('link', { name: /mi perfil/i })).not.toBeInTheDocument()
  })

  it('HU4-CP11: al seleccionar Mi perfil en el desplegable se abre el perfil del usuario', async () => {
    const user = userEvent.setup()
    await abrirSesionPorApi('cliente@esibuy.test')
    renderApp('/products')

    await user.click(await screen.findByRole('button', { name: /mi perfil/i }))
    await user.click(await screen.findByRole('menuitem', { name: /mi perfil/i }))

    expect(await screen.findByRole('heading', { level: 1, name: /mi perfil/i })).toBeInTheDocument()
    expect(await screen.findByLabelText('Nombre')).toHaveValue('Carlos')
  })
})

describe('AppHeader: Mis pedidos (HU11)', () => {
  it('HU11-CP18: el cliente tiene el enlace a sus pedidos y lleva a Mis pedidos', async () => {
    const user = userEvent.setup()
    await abrirSesionPorApi('cliente@esibuy.test')
    renderApp('/products')

    await user.click(await screen.findByRole('button', { name: /mi perfil/i }))
    await user.click(await screen.findByRole('menuitem', { name: /mis pedidos/i }))

    await waitFor(() => expect(screen.getByTestId('ruta-actual')).toHaveTextContent(new RegExp('^/orders$')))
  })

  it('HU11-CP18: el administrador no tiene el enlace a Mis pedidos del cliente', async () => {
    await abrirSesionPorApi('admin@esibuy.test')
    renderApp('/admin')
    await screen.findByRole('button', { name: /cerrar sesión/i })
    expect(screen.queryByRole('link', { name: /mis pedidos/i })).not.toBeInTheDocument()
  })
})

describe('AppHeader: Mis favoritos (HU14)', () => {
  it('HU14-CP32: el cliente tiene el enlace a sus favoritos y lleva a Mis favoritos', async () => {
    const user = userEvent.setup()
    await abrirSesionPorApi('cliente@esibuy.test')
    renderApp('/products')

    await user.click(await screen.findByRole('button', { name: 'Mi perfil' }))
    await user.click(await screen.findByRole('menuitem', { name: 'Favoritos' }))

    await waitFor(() => expect(screen.getByTestId('ruta-actual')).toHaveTextContent(new RegExp('^/favorites$')))
  })

  it('HU528-CP40: el cliente tiene además el enlace a sus listas de deseos y lleva a Mis listas de deseos', async () => {
    const user = userEvent.setup()
    await abrirSesionPorApi('cliente@esibuy.test')
    renderApp('/products')

    await user.click(await screen.findByRole('button', { name: 'Mi perfil' }))
    await user.click(await screen.findByRole('menuitem', { name: 'Listas de deseos' }))

    await waitFor(() => expect(screen.getByTestId('ruta-actual')).toHaveTextContent(new RegExp('^/wishlist$')))
  })

  it('HU528-CP40: el vendedor y el administrador no tienen el enlace a las listas de deseos', async () => {
    await abrirSesionPorApi('vendedor@esibuy.test')
    const { unmount } = renderApp('/seller/products')
    await screen.findByRole('button', { name: /cerrar sesión/i })
    expect(screen.queryByRole('link', { name: 'Listas de deseos' })).not.toBeInTheDocument()
    unmount()

    await abrirSesionPorApi('admin@esibuy.test')
    renderApp('/admin')
    await screen.findByRole('button', { name: /cerrar sesión/i })
    expect(screen.queryByRole('link', { name: 'Listas de deseos' })).not.toBeInTheDocument()
  })

  it('HU14-CP32: el vendedor y el administrador no tienen el enlace a favoritos', async () => {
    await abrirSesionPorApi('vendedor@esibuy.test')
    const { unmount } = renderApp('/seller/products')
    await screen.findByRole('button', { name: /cerrar sesión/i })
    expect(screen.queryByRole('link', { name: 'Favoritos' })).not.toBeInTheDocument()
    unmount()

    await abrirSesionPorApi('admin@esibuy.test')
    renderApp('/admin')
    await screen.findByRole('button', { name: /cerrar sesión/i })
    expect(screen.queryByRole('link', { name: 'Favoritos' })).not.toBeInTheDocument()
  })
})

// El logotipo de la cabecera lleva al inicio de quien lo pulsa (HU30, AB#27): con sesión, a la página de inicio de su
// rol (la misma a la que lleva el login); sin sesión, a la home. Antes llevaba siempre a la home de invitado.
// PENDIENTE DE CONFIRMAR CON EL EQUIPO: caso HU30-CP01, propuesto.
describe('AppHeader (HU30): el logotipo lleva al inicio de cada usuario', () => {
  const logotipo = () => screen.findByRole('link', { name: 'ESIBuy' })

  it.each([
    ['cliente@esibuy.test', '/products'],
    ['vendedor@esibuy.test', '/seller/products'],
    ['admin@esibuy.test', '/admin'],
  ])('HU30-CP01: con la sesión de %s, el logotipo lleva a %s', async (email, inicio) => {
    await abrirSesionPorApi(email)
    renderApp('/profile')

    if (email === 'cliente@esibuy.test') await screen.findByRole('button', { name: 'Mi perfil' })
    else await screen.findByRole('button', { name: /cerrar sesión/i })
    expect(await logotipo()).toHaveAttribute('href', inicio)
    expect((await logotipo()).querySelector('img')).toHaveAttribute('src', '/images/esibuy-cart-icon.svg')
  })

  it('HU30-CP01: sin sesión, el logotipo lleva a la home', async () => {
    renderCabeceraDeInvitado()

    await screen.findByRole('link', { name: /iniciar sesión/i })
    expect(await logotipo()).toHaveAttribute('href', '/')
  })

  it('HU30-CP01: un cliente que pulsa el logotipo llega a los productos, no a la home de invitado', async () => {
    const user = userEvent.setup()
    await abrirSesionPorApi('cliente@esibuy.test')
    renderApp('/profile')

    await user.click(await logotipo())

    await waitFor(() => expect(screen.getByTestId('ruta-actual')).toHaveTextContent(new RegExp('^/products$')))
  })
})

describe('AppHeader (HU44): incidencias del cliente', () => {
  it('HU44-CP32: el cliente ve Incidencias en el desplegable y llega a Mis incidencias', async () => {
    const user = userEvent.setup()
    await abrirSesionPorApi('cliente@esibuy.test')
    renderApp('/products')

    await user.click(await screen.findByRole('button', { name: /mi perfil/i }))
    await user.click(await screen.findByRole('menuitem', { name: /^incidencias$/i }))

    await esperarRuta('/incidents')
    expect(await screen.findByRole('heading', { level: 1, name: /mis incidencias/i })).toBeInTheDocument()
  })

  it('HU44-CP32: Incidencias conserva el foco de teclado dentro del desplegable', async () => {
    const user = userEvent.setup()
    await abrirSesionPorApi('cliente@esibuy.test')
    renderApp('/products')

    await user.click(await screen.findByRole('button', { name: /mi perfil/i }))
    const enlace = await screen.findByRole('menuitem', { name: /^incidencias$/i })

    enlace.focus()
    expect(enlace).toHaveFocus()
  })
})

describe('AppHeader (HU44): incidencias del vendedor, del administrador y sin sesión', () => {
  it('HU44-CP33: el vendedor ve el botón Incidencias y lleva a Mis incidencias', async () => {
    const user = userEvent.setup()
    await abrirSesionPorApi('vendedor@esibuy.test')
    renderApp('/seller/products')

    await user.click(await screen.findByRole('link', { name: /^incidencias$/i }))

    await esperarRuta('/incidents')
    expect(await screen.findByRole('heading', { level: 1, name: /mis incidencias/i })).toBeInTheDocument()
  })

  it('HU44-CP33: el administrador no ve el botón Incidencias', async () => {
    await abrirSesionPorApi('admin@esibuy.test')
    renderApp('/admin')

    await screen.findByRole('button', { name: /cerrar sesión/i })
    expect(screen.queryByRole('link', { name: /^incidencias$/i })).not.toBeInTheDocument()
  })

  it('HU44-CP33: sin sesión no se ve el botón Incidencias', async () => {
    renderCabeceraDeInvitado()

    await screen.findByRole('link', { name: /iniciar sesión/i })
    expect(screen.queryByRole('link', { name: /^incidencias$/i })).not.toBeInTheDocument()
  })

  it('HU44-CP33: el administrador que abre Mis incidencias o Nueva incidencia vuelve a su panel', async () => {
    await abrirSesionPorApi('admin@esibuy.test')
    const { unmount } = renderApp('/incidents')
    await waitFor(() => expect(screen.getByTestId('ruta-actual')).toHaveTextContent(new RegExp('^/admin$')))
    unmount()

    renderApp('/incidents/new')

    await waitFor(() => expect(screen.getByTestId('ruta-actual')).toHaveTextContent(new RegExp('^/admin$')))
  })

  it('HU44-CP33: sin sesión, Mis incidencias lleva al login', async () => {
    renderApp('/incidents')

    await waitFor(() => expect(screen.getByTestId('ruta-actual')).toHaveTextContent(new RegExp('^/login$')))
  })
})

describe('AppHeader (HU45): acceso a ESIBuy Premium', () => {
  // Premium ya no está en el desplegable: su sección va dentro de «Mi perfil», con el botón para hacerse Premium.
  it('HU45-CP27: el cliente llega a ESIBuy Premium desde «Mi perfil» en el desplegable', async () => {
    const user = userEvent.setup()
    await abrirSesionPorApi('nuevo@esibuy.test')
    renderApp('/products')

    await user.click(await screen.findByRole('button', { name: /mi perfil/i }))
    await user.click(await screen.findByRole('menuitem', { name: /mi perfil/i }))

    await esperarRuta('/profile')
    expect(await screen.findByRole('heading', { level: 2, name: /esibuy premium/i })).toBeInTheDocument()
    expect(await screen.findByRole('link', { name: /hazte premium/i })).toHaveAttribute('href', '/premium/pago')
  })

  // Campanita de las alertas (AB#531): sustituye al punto que AB#529 ponía en el botón de la cuenta y a «Mis alertas»
  // en su menú. PENDIENTE DE CONFIRMAR CON EL EQUIPO: caso HU531-CP11, propuesto.
  it('HU531-CP11: «Mis alertas» ya no está en el menú de la cuenta: se llega por la campanita', async () => {
    const user = userEvent.setup()
    await abrirSesionPorApi('cliente@esibuy.test')
    renderApp('/products')

    await user.click(await screen.findByRole('button', { name: 'Mi perfil' }))
    const menu = within(await screen.findByRole('menu'))

    expect(menu.getByRole('menuitem', { name: 'Mis pedidos' })).toBeInTheDocument()
    expect(menu.queryByRole('menuitem', { name: 'Mis alertas' })).not.toBeInTheDocument()
  })

  // Desde AB#530 la campanita abre un desplegable con las últimas alertas; a «Mis alertas» se llega desde él
  it('HU531-CP11: el cliente tiene una campanita en la cabecera que lleva a «Mis alertas»', async () => {
    const user = userEvent.setup()
    await abrirSesionPorApi('cliente@esibuy.test')
    renderApp('/products')

    // Se espera a que la cabecera haya cargado las alertas (la campanita ya avisa) antes de pulsarla
    const campanita = await screen.findByRole('button', { name: 'Mis alertas' })
    await waitFor(() => expect(campanita).toHaveAccessibleDescription(/sin leer/))
    await user.click(screen.getByRole('button', { name: 'Mis alertas' }))
    const panel = await screen.findByRole('dialog', { name: 'Alertas' })
    expect(panel).toHaveStyle({ position: 'fixed', left: 'auto', right: tokens.spacingHorizontalL, margin: '0px' })
    await user.click(within(panel).getByRole('link', { name: /Ver todas las alertas/ }))

    await esperarRuta('/alerts')
    expect(await screen.findByRole('heading', { level: 1, name: 'Mis alertas' })).toBeInTheDocument()
  })

  it('HU531-CP11: con alertas sin leer, la campanita lleva su número y lo anuncia sin cambiar su nombre; el botón de la cuenta no lleva indicador', async () => {
    await abrirSesionPorApi('cliente@esibuy.test')
    renderApp('/products')

    const campanita = await screen.findByRole('button', { name: 'Mis alertas' })
    expect(await within(campanita).findByTestId('contador-alertas')).toHaveTextContent('1')
    expect(campanita).toHaveAccessibleDescription('Tienes 1 alerta sin leer')
    const perfil = screen.getByRole('button', { name: 'Mi perfil' })
    expect(perfil).not.toHaveAccessibleDescription(/alerta/)
  })

  it('HU531-CP11: con más de nueve alertas sin leer, la campanita muestra 9+ y anuncia el número exacto', async () => {
    const alertas = Array.from({ length: 12 }, (_, i) => ({
      id: `a-${i}`,
      tipo: 'DISPONIBILIDAD',
      fecha: '2026-11-26T10:00:00Z',
      leida: false,
      producto: { id: `p-${i}`, nombre: `Producto ${i}`, imagen: '', precioAnterior: null, precioNuevo: null },
    }))
    server.use(http.get('/api/customer/alerts', () => HttpResponse.json({ mensaje: 'Alertas consultadas correctamente', alertas })))
    await abrirSesionPorApi('cliente@esibuy.test')
    renderApp('/products')

    const campanita = await screen.findByRole('button', { name: 'Mis alertas' })
    expect(await within(campanita).findByTestId('contador-alertas')).toHaveTextContent('9+')
    expect(campanita).toHaveAccessibleDescription('Tienes 12 alertas sin leer')
  })

  it('HU531-CP11: sin alertas sin leer, la campanita no lleva número ni descripción', async () => {
    server.use(http.get('/api/customer/alerts', () => HttpResponse.json({ mensaje: 'No tienes alertas', alertas: [] })))
    await abrirSesionPorApi('cliente@esibuy.test')
    const peticiones = espiarFetch()
    renderApp('/products')

    const campanita = await screen.findByRole('button', { name: 'Mis alertas' })
    // Con las alertas ya cargadas: antes de que lleguen tampoco hay número
    await peticionesAtendidas(peticiones)
    expect(within(campanita).queryByTestId('contador-alertas')).not.toBeInTheDocument()
    expect(campanita).not.toHaveAccessibleDescription(/sin leer/)
  })

  it('HU531-CP11: el vendedor no tiene campanita de alertas', async () => {
    await abrirSesionPorApi('vendedor@esibuy.test')
    renderApp('/seller/products')

    await screen.findByRole('button', { name: /cerrar sesión/i })
    expect(screen.queryByRole('button', { name: 'Mis alertas' })).not.toBeInTheDocument()
  })

  it('HU45-CP27: el vendedor, el administrador y quien no tiene sesión no ven el botón Premium', async () => {
    const invitado = renderCabeceraDeInvitado()
    await screen.findByRole('link', { name: /iniciar sesión/i })
    expect(screen.queryByRole('link', { name: /^premium$/i })).not.toBeInTheDocument()
    invitado.unmount()

    await abrirSesionPorApi('vendedor@esibuy.test')
    const vendedor = renderApp('/seller/products')
    await screen.findByRole('button', { name: /cerrar sesión/i })
    expect(screen.queryByRole('link', { name: /^premium$/i })).not.toBeInTheDocument()
    vendedor.unmount()

    await abrirSesionPorApi('admin@esibuy.test')
    renderApp('/admin')
    await screen.findByRole('button', { name: /cerrar sesión/i })
    expect(screen.queryByRole('link', { name: /^premium$/i })).not.toBeInTheDocument()
  })
})
