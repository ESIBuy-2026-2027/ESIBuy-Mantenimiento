import { describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import { abrirSesionPorApi, renderApp } from '../test/renderApp'

// La marca que activa en el móvil los objetivos táctiles de 44 px del cliente (index.css)
const zonaCliente = () => document.documentElement.hasAttribute('data-zona-cliente')

describe('AppLayout: zona del cliente', () => {
  it('movil-tactil: con sesión de cliente marca la página como zona del cliente', async () => {
    await abrirSesionPorApi('cliente@esibuy.test')
    const { unmount } = renderApp('/products')
    await screen.findByRole('heading', { level: 1, name: /productos/i })

    expect(zonaCliente()).toBe(true)

    // Al salir de la aplicación (o cerrar sesión) se quita, para no afectar a otros roles
    unmount()
    expect(zonaCliente()).toBe(false)
  })

  it('movil-tactil: con sesión de vendedor no se marca: sus pantallas no cambian', async () => {
    await abrirSesionPorApi('vendedor@esibuy.test')
    renderApp('/seller/products')
    await screen.findByRole('heading', { level: 1 })

    expect(zonaCliente()).toBe(false)
  })
})
