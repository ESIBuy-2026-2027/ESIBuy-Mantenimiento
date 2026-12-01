import { describe, it, expect } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import userEvent from '@testing-library/user-event'
import { server } from '../mocks/server'
import { abrirSesionPorApi, renderApp } from '../test/renderApp'

describe('SellerOrdersPage', () => {
  it('sellerOrdersPage: el vendedor consulta pedidos reales y abre el detalle', async () => {
    const user = userEvent.setup()
    await abrirSesionPorApi('vendedor@esibuy.test')
    renderApp('/seller/orders')

    // Cada fila abre su detalle con «Ver detalle»
    const fila = (await screen.findByText('ESB-2026-000103')).closest('tr')
    expect(screen.getAllByText(/Carlos Cliente/i).length).toBeGreaterThan(0)
    expect(screen.queryByRole('button', { name: /reparto/i })).not.toBeInTheDocument()
    await user.click(within(fila).getByRole('link', { name: 'Ver detalle' }))

    await waitFor(() =>
      expect(screen.getByTestId('ruta-actual')).toHaveTextContent(/^\/seller\/orders\/o-103$/),
    )
  })

  it('sellerOrdersPage: un vendedor sin pedidos muestra el estado vacío', async () => {
    await abrirSesionPorApi('vendedor-vacio@esibuy.test')
    renderApp('/seller/orders')

    expect(await screen.findByRole('heading', { name: 'Todavía no tienes pedidos' })).toBeInTheDocument()
  })
})

 
describe('SellerOrdersPage: paginación', () => {
  it('muestra diez pedidos por página y permite avanzar al resto', async () => {
    const pedidos = Array.from({ length: 12 }, (_, index) => ({
      id: `pedido-${index + 1}`,
      vendedor: { id: 'u-2', nombreComercial: 'TecnoVera' },
      numeroPedido: `ESB-2026-${String(index + 1).padStart(6, '0')}`,
      total: 25,
      estado: 'PAGADO',
      direccionEnvio: { destinatario: `Cliente ${index + 1}` },
      lineas: [{ productoId: 'p-1', cantidad: 1 }],
      createdAt: `2026-11-${String(index + 1).padStart(2, '0')}T10:00:00Z`,
    }))
    const user = userEvent.setup()
    server.use(http.get('/api/seller/orders', () => HttpResponse.json(pedidos)))
    await abrirSesionPorApi('vendedor@esibuy.test')
    renderApp('/seller/orders')

    expect(await screen.findByText('ESB-2026-000001')).toBeInTheDocument()
    expect(screen.getAllByRole('row')).toHaveLength(11)
    expect(screen.getByText('Mostrando 1–10 de 12 pedidos')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /siguiente/i }))

    expect(await screen.findByText('ESB-2026-000011')).toBeInTheDocument()
    expect(screen.getAllByRole('row')).toHaveLength(3)
    expect(screen.getByText('Mostrando 11–12 de 12 pedidos')).toBeInTheDocument()
  })
})
