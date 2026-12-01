import { describe, expect, it } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { server } from '../../mocks/server'
import { abrirSesionPorApi, renderApp } from '../../test/renderApp'

// Desplegable de la campanita (AB#530): al pulsarla se ven las últimas alertas, se pueden marcar como leídas (una o
// todas) sin salir de la página, pulsar una abre «Mis alertas» con ella resaltada y «Ver todas las alertas» lleva a la
// página completa. El servidor simulado guarda el estado, como el real.
// PENDIENTE DE CONFIRMAR CON EL EQUIPO: casos HU530-CP32 a CP35, propuestos.

const URL_ALERTAS = '/api/customer/alerts'

const alerta = (id, tipo, leida, producto, extra = {}) => ({
  id,
  tipo,
  fecha: '2026-11-26T10:00:00Z',
  leida,
  producto: { id: `p-${id}`, imagen: '', precioAnterior: null, precioNuevo: null, precioActual: null, ...producto },
  categoria: null,
  ...extra,
})

// Seis alertas, de la más reciente a la más antigua: dos sin leer
const ALERTAS = () => [
  alerta('a-6', 'BAJADA_PRECIO', false, { nombre: 'Teclado mecánico', precioAnterior: 89.5, precioNuevo: 74.9 }),
  alerta('a-5', 'PRODUCTO_NUEVO', false, { nombre: 'Robot de cocina', precioActual: 199 }, {
    categoria: { id: 'cat-2', nombre: 'Hogar' },
  }),
  alerta('a-4', 'DISPONIBILIDAD', true, { nombre: 'Ratón inalámbrico' }),
  alerta('a-3', 'DISPONIBILIDAD', true, { nombre: 'Monitor 27 pulgadas' }),
  alerta('a-2', 'DISPONIBILIDAD', true, { nombre: 'Altavoz Bluetooth' }),
  alerta('a-1', 'DISPONIBILIDAD', true, { nombre: 'Webcam Full HD' }),
]

function servidorConEstado(alertas = ALERTAS()) {
  const estado = { alertas, marcadas: [], todas: 0 }
  server.use(
    http.get(URL_ALERTAS, () => HttpResponse.json({ mensaje: 'Alertas consultadas correctamente', alertas: estado.alertas })),
    http.patch(`${URL_ALERTAS}/read`, () => {
      estado.todas += 1
      const marcadas = estado.alertas.filter((candidata) => !candidata.leida).length
      estado.alertas = estado.alertas.map((candidata) => ({ ...candidata, leida: true }))
      return HttpResponse.json({ mensaje: 'Alertas marcadas como leídas', marcadas })
    }),
    http.patch(`${URL_ALERTAS}/:id/read`, ({ params }) => {
      estado.marcadas.push(params.id)
      estado.alertas = estado.alertas.map((candidata) =>
        candidata.id === params.id ? { ...candidata, leida: true } : candidata,
      )
      return HttpResponse.json({
        mensaje: 'Alerta marcada como leída',
        alerta: estado.alertas.find((candidata) => candidata.id === params.id),
      })
    }),
  )
  return estado
}

const esperarRuta = (ruta) =>
  waitFor(() => expect(screen.getByTestId('ruta-actual')).toHaveTextContent(new RegExp(`^${ruta}$`)))

async function abrirDesplegable(user, alertas) {
  const estado = servidorConEstado(alertas)
  await abrirSesionPorApi('cliente@esibuy.test')
  renderApp('/products')
  const campanita = await screen.findByRole('button', { name: 'Mis alertas' })
  if (alertas?.length !== 0) await waitFor(() => expect(campanita).toHaveAccessibleDescription(/sin leer/))
  await user.click(campanita)
  const panel = await screen.findByRole('dialog', { name: 'Alertas' })
  return { estado, panel, campanita }
}

describe('AlertsPanel (campanita)', () => {
  it('HU530-CP32: al pulsar la campanita se abre un desplegable con las cinco alertas más recientes, las nuevas resaltadas', async () => {
    const user = userEvent.setup()
    const { panel } = await abrirDesplegable(user)

    const items = within(within(panel).getByRole('list', { name: 'Últimas alertas' })).getAllByRole('listitem')
    expect(items).toHaveLength(5)
    expect(within(items[0]).getByText('Teclado mecánico')).toBeInTheDocument()
    expect(within(items[0]).getByText('¡Bajada de precio!')).toBeInTheDocument()
    expect(within(items[0]).getByText('Nueva')).toBeInTheDocument()
    expect(within(items[0]).getByText(/74,90/)).toBeInTheDocument()
    expect(within(items[1]).getByText(/Nuevo en Hogar/)).toBeInTheDocument()
    expect(within(items[2]).queryByText('Nueva')).not.toBeInTheDocument()
    expect(within(panel).queryByText('Webcam Full HD')).not.toBeInTheDocument()
    expect(within(panel).getByText('Tienes 2 alertas sin leer')).toBeInTheDocument()
    expect(within(panel).getByRole('link', { name: /Ver todas las alertas/ })).toHaveAttribute('href', '/alerts')
  })

  it('HU530-CP32: sin alertas, el desplegable lo dice y sigue llevando a «Mis alertas»', async () => {
    const user = userEvent.setup()
    const { panel } = await abrirDesplegable(user, [])

    expect(within(panel).getByText('No tienes alertas')).toBeInTheDocument()
    expect(within(panel).queryByRole('button', { name: 'Marcar todas las alertas como leídas' })).not.toBeInTheDocument()
    expect(within(panel).getByRole('link', { name: /Ver todas las alertas/ })).toBeInTheDocument()
  })

  it('HU530-CP32: al abrirse el foco entra en el desplegable; Escape o la ✕ lo cierran y devuelven el foco a la campanita, como el carrito', async () => {
    const user = userEvent.setup()
    const { panel, campanita } = await abrirDesplegable(user)

    expect(campanita).toHaveAttribute('aria-expanded', 'true')
    await waitFor(() => expect(within(panel).getByRole('heading', { name: 'Alertas' })).toHaveFocus())
    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Alertas' })).not.toBeInTheDocument())
    expect(campanita).toHaveFocus()
    expect(campanita).toHaveAttribute('aria-expanded', 'false')

    await user.click(campanita)
    const otraVez = await screen.findByRole('dialog', { name: 'Alertas' })
    await user.click(within(otraVez).getByRole('button', { name: 'Cerrar alertas' }))
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Alertas' })).not.toBeInTheDocument())
    expect(campanita).toHaveFocus()
  })

  it('HU530-CP37: solo un desplegable de la cabecera abierto a la vez: abrir la campanita cierra el carrito y al revés', async () => {
    const user = userEvent.setup()
    const { campanita } = await abrirDesplegable(user)
    const carrito = screen.getByRole('button', { name: /^Carrito/ })

    await user.click(carrito)
    expect(await screen.findByRole('region', { name: 'Tu carrito' })).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Alertas' })).not.toBeInTheDocument())

    await user.click(campanita)
    expect(await screen.findByRole('dialog', { name: 'Alertas' })).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('region', { name: 'Tu carrito' })).not.toBeInTheDocument())
  })

  it('HU530-CP33: una alerta se marca como leída desde el desplegable sin salir de él, y la campanita baja su número', async () => {
    const user = userEvent.setup()
    const { estado, panel, campanita } = await abrirDesplegable(user)

    await user.click(within(panel).getByRole('button', { name: 'Marcar como leída la alerta de Teclado mecánico' }))

    await waitFor(() => expect(campanita).toHaveAccessibleDescription('Tienes 1 alerta sin leer'))
    expect(estado.marcadas).toEqual(['a-6'])
    expect(screen.getByRole('dialog', { name: 'Alertas' })).toBeInTheDocument()
    const [primera] = within(panel).getAllByRole('listitem')
    expect(within(primera).queryByText('Nueva')).not.toBeInTheDocument()
    expect(within(primera).queryByRole('button', { name: /Marcar como leída/ })).not.toBeInTheDocument()
  })

  it('HU530-CP34: «Marcar todas como leídas» del desplegable las marca de una vez y la campanita deja de avisar', async () => {
    const user = userEvent.setup()
    const { estado, panel, campanita } = await abrirDesplegable(user)

    await user.click(within(panel).getByRole('button', { name: 'Marcar todas las alertas como leídas' }))

    await waitFor(() => expect(campanita).not.toHaveAccessibleDescription(/sin leer/))
    expect(estado.todas).toBe(1)
    expect(within(panel).queryByText('Nueva')).not.toBeInTheDocument()
    expect(within(panel).getByText('Estás al día')).toBeInTheDocument()
    expect(
      within(panel).queryByRole('button', { name: 'Marcar todas las alertas como leídas' }),
    ).not.toBeInTheDocument()
  })

  it('HU530-CP35: al pulsar una alerta se cierra el desplegable, se marca como leída y se abre «Mis alertas» con ella resaltada', async () => {
    const user = userEvent.setup()
    const { estado, panel } = await abrirDesplegable(user)

    await user.click(within(panel).getByRole('button', { name: /^Robot de cocina/ }))

    await esperarRuta('/alerts')
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Alertas' })).not.toBeInTheDocument())
    expect(estado.marcadas).toEqual(['a-5'])
    const lista = await screen.findByRole('list', { name: 'Tus alertas' })
    const elegida = within(lista).getByRole('link', { name: 'Robot de cocina' }).closest('article')
    expect(elegida).toHaveAttribute('data-destacada', 'true')
    await waitFor(() => expect(within(elegida).getByRole('link', { name: 'Robot de cocina' })).toHaveFocus())
  })

  it('HU530-CP35: estando ya en «Mis alertas», pulsar una alerta del desplegable la resalta y la página la muestra ya leída', async () => {
    const user = userEvent.setup()
    servidorConEstado()
    await abrirSesionPorApi('cliente@esibuy.test')
    renderApp('/alerts')
    const lista = await screen.findByRole('list', { name: 'Tus alertas' })
    const tarjeta = () => within(lista).getByRole('link', { name: 'Teclado mecánico' }).closest('article')
    expect(within(tarjeta()).getByText('Nueva')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Mis alertas' }))
    const panel = await screen.findByRole('dialog', { name: 'Alertas' })
    await user.click(within(panel).getByRole('button', { name: /^Teclado mecánico/ }))

    await waitFor(() => expect(within(tarjeta()).queryByText('Nueva')).not.toBeInTheDocument())
    expect(tarjeta()).toHaveAttribute('data-destacada', 'true')
  })

  it('HU530-CP35: «Ver todas las alertas» cierra el desplegable y lleva a «Mis alertas»', async () => {
    const user = userEvent.setup()
    const { panel } = await abrirDesplegable(user)

    await user.click(within(panel).getByRole('link', { name: /Ver todas las alertas/ }))

    await esperarRuta('/alerts')
    expect(await screen.findByRole('heading', { level: 1, name: 'Mis alertas' })).toBeInTheDocument()
    expect(screen.queryByRole('dialog', { name: 'Alertas' })).not.toBeInTheDocument()
  })
})
