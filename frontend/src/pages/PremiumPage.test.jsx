import { describe, expect, it } from 'vitest'
import { http, HttpResponse } from 'msw'
import { server } from '../mocks/server'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { abrirSesionPorApi, renderApp } from '../test/renderApp'

// Del mock: Nora (nuevo@esibuy.test) es cliente Estándar y Carlos (cliente@esibuy.test), cliente Premium.
async function abrirPremium(email) {
  await abrirSesionPorApi(email)
  renderApp('/premium')
  await screen.findByRole('heading', { level: 1, name: /esibuy premium/i })
}

// hidden: true en lo que está dentro de las confirmaciones: Fluent las marca con aria-hidden un poco después de
// abrirlas y, con la máquina cargada, la búsqueda por rol fallaba al azar (como en AdminCategoriesPage.test.jsx)
describe('PremiumPage (HU45): ventajas de ESIBuy Premium', () => {
  it('HU45-CP29: muestra las tres ventajas de ESIBuy Premium, cada una con su texto, y ningún precio', async () => {
    await abrirPremium('nuevo@esibuy.test')

    const lista = screen.getByRole('list', { name: /ventajas/i })
    const ventajas = within(lista).getAllByRole('listitem')
    expect(ventajas).toHaveLength(3)
    expect(within(ventajas[0]).getByRole('heading', { level: 3, name: 'Descuentos exclusivos' })).toBeInTheDocument()
    expect(within(ventajas[1]).getByRole('heading', { level: 3, name: 'Sin gastos de envío' })).toBeInTheDocument()
    expect(within(ventajas[2]).getByRole('heading', { level: 3, name: 'Envíos más rápidos' })).toBeInTheDocument()
    ventajas.forEach((ventaja) => expect(within(ventaja).getByRole('paragraph')).not.toBeEmptyDOMElement())
    expect(screen.getByRole('main')).not.toHaveTextContent(/€|\d+[.,]\d{2}|precio de la suscripción/i)
  })

  it('HU45-CP29: la jerarquía de encabezados empieza por un único h1', async () => {
    await abrirPremium('nuevo@esibuy.test')

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(screen.getByRole('heading', { level: 2, name: /ventajas/i })).toBeInTheDocument()
  })

  it('HU45-CP30: sin sesión, la vista Premium lleva al login', async () => {
    renderApp('/premium')

    await waitFor(() => expect(screen.getByTestId('ruta-actual')).toHaveTextContent(new RegExp('^/login$')))
  })

  it('HU45-CP30: el vendedor y el administrador no entran en la vista Premium: vuelven a su inicio', async () => {
    await abrirSesionPorApi('vendedor@esibuy.test')
    const { unmount } = renderApp('/premium')
    await waitFor(() => expect(screen.getByTestId('ruta-actual')).toHaveTextContent(new RegExp('^/seller/products$')))
    unmount()

    await abrirSesionPorApi('admin@esibuy.test')
    renderApp('/premium')
    await waitFor(() => expect(screen.getByTestId('ruta-actual')).toHaveTextContent(new RegExp('^/admin$')))
  })

  it('HU45-CP31: el cliente Premium ve que ya es ESIBuy Premium y no se le ofrece la pasarela', async () => {
    await abrirPremium('cliente@esibuy.test')

    expect(await screen.findByText('MIEMBRO ESIBUY PREMIUM')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /hazte premium/i })).not.toBeInTheDocument()
  })

  it('HU45-CP32: el cliente Estándar ve Hazte Premium, que lleva a la pasarela de pago', async () => {
    await abrirPremium('nuevo@esibuy.test')

    const enlace = await screen.findByRole('link', { name: /hazte premium/i })
    expect(enlace).toHaveAttribute('href', '/premium/pago')
    expect(screen.queryByText('MIEMBRO ESIBUY PREMIUM')).not.toBeInTheDocument()
  })

  it('CLI-02: el cliente Estándar no ve opciones para cancelar Premium', async () => {
    await abrirPremium('nuevo@esibuy.test')

    expect(screen.queryByRole('button', { name: /cancelar mi suscripción/i })).not.toBeInTheDocument()
  })

  it('CLI-02: el cliente Premium puede abrir y cancelar la primera confirmación sin avanzar', async () => {
    const usuario = userEvent.setup()
    await abrirPremium('cliente@esibuy.test')

    await usuario.click(await screen.findByRole('button', { name: /cancelar mi suscripción/i }))
    expect(await screen.findByRole('alertdialog', { name: /¿estás seguro\?/i, hidden: true })).toBeInTheDocument()

    await usuario.click(screen.getByRole('button', { name: /no, mantener premium/i, hidden: true }))
    expect(screen.queryByRole('alertdialog', { hidden: true })).not.toBeInTheDocument()
    expect(screen.getByText('MIEMBRO ESIBUY PREMIUM')).toBeInTheDocument()
  })

  it('CLI-02: continuar muestra una segunda confirmación con las ventajas que perderá', async () => {
    const usuario = userEvent.setup()
    await abrirPremium('cliente@esibuy.test')

    await usuario.click(await screen.findByRole('button', { name: /cancelar mi suscripción/i }))
    await usuario.click(await screen.findByRole('button', { name: /^continuar$/i, hidden: true }))

    const segundaConfirmacion = await screen.findByRole('alertdialog', { name: /ventajas que perderás/i, hidden: true })
    expect(segundaConfirmacion).toHaveTextContent(/descuentos exclusivos/i)
    expect(segundaConfirmacion).toHaveTextContent(/envíos sin coste/i)
    expect(segundaConfirmacion).toHaveTextContent(/prioridad en los envíos/i)
    expect(within(segundaConfirmacion).getByRole('button', { name: /sí, cancelar premium/i, hidden: true })).toBeEnabled()
  })

  it('CLI-02: confirmar la baja cambia la pantalla a cliente Estándar', async () => {
    const usuario = userEvent.setup()
    await abrirPremium('cliente@esibuy.test')

    await usuario.click(await screen.findByRole('button', { name: /cancelar mi suscripción/i }))
    await usuario.click(await screen.findByRole('button', { name: /^continuar$/i, hidden: true }))
    await usuario.click(await screen.findByRole('button', { name: /sí, cancelar premium/i, hidden: true }))

    expect(await screen.findByRole('link', { name: /hazte premium/i })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /cancelar mi suscripción/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('alertdialog', { hidden: true })).not.toBeInTheDocument()
  })

  it('CLI-02: si falla la cancelación, informa del error y permite reintentar', async () => {
    const usuario = userEvent.setup()
    server.use(
      http.delete('/api/perfil/premium', () =>
        HttpResponse.json({ mensaje: 'Error interno' }, { status: 500 }),
      ),
    )
    await abrirPremium('cliente@esibuy.test')

    await usuario.click(await screen.findByRole('button', { name: /cancelar mi suscripción/i }))
    await usuario.click(await screen.findByRole('button', { name: /^continuar$/i, hidden: true }))
    await usuario.click(await screen.findByRole('button', { name: /sí, cancelar premium/i, hidden: true }))

    expect(await screen.findByText(/no se ha podido cancelar premium/i)).toBeInTheDocument()
    expect(screen.getByRole('alertdialog', { name: /ventajas que perderás/i, hidden: true })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /sí, cancelar premium/i, hidden: true })).toBeEnabled()
  })

  it('CLI-02: mantener Premium en la segunda confirmación cierra el diálogo sin cambiar el estado', async () => {
    const usuario = userEvent.setup()
    await abrirPremium('cliente@esibuy.test')

    await usuario.click(await screen.findByRole('button', { name: /cancelar mi suscripción/i }))
    await usuario.click(await screen.findByRole('button', { name: /^continuar$/i, hidden: true }))
    await usuario.click(await screen.findByRole('button', { name: /mantener premium/i, hidden: true }))

    expect(screen.queryByRole('alertdialog', { hidden: true })).not.toBeInTheDocument()
    expect(screen.getByText('MIEMBRO ESIBUY PREMIUM')).toBeInTheDocument()
  })
})
