import { describe, it, expect } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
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
