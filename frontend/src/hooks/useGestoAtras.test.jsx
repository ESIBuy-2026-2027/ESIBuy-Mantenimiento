import { afterEach, describe, expect, it } from 'vitest'
import { fireEvent, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { abrirSesionPorApi, renderApp } from '../test/renderApp'
import { simularMovil } from '../test/utils'
import { BORDE_DEL_SISTEMA, DISTANCIA_MINIMA } from './useGestoAtras'

const ruta = () => screen.getByTestId('ruta-actual').textContent

// Un dedo que se apoya en `desde` y se levanta en `hasta` (en horizontal, salvo que se pida desviarse `dy`)
function deslizar(desde, hasta, { dy = 0, objetivo = document.body } = {}) {
  fireEvent.touchStart(objetivo, { touches: [{ clientX: desde, clientY: 300 }] })
  fireEvent.touchEnd(objetivo, { changedTouches: [{ clientX: hasta, clientY: 300 + dy }] })
}

const enlaceA = (prefijo) =>
  waitFor(() => {
    const enlace = [...document.querySelectorAll('a[href]')].find((a) => a.getAttribute('href').startsWith(prefijo))
    if (!enlace) throw new Error(`Sin enlace a ${prefijo}`)
    return enlace
  })

// El cliente entra en el catálogo y, desde ahí, en un producto: hay una pantalla anterior a la que volver
async function clienteEnUnProducto() {
  const user = userEvent.setup()
  await abrirSesionPorApi('cliente@esibuy.test')
  renderApp('/products')
  await user.click(await enlaceA('/products/'))
  await waitFor(() => expect(ruta()).toMatch(/^\/products\/.+/))
  return ruta()
}

let restaurar = () => {}

afterEach(() => {
  restaurar()
  restaurar = () => {}
})

describe('useGestoAtras: deslizar a la derecha para volver atrás en el móvil', () => {
  it('movil-gesto-atras: el cliente en el móvil vuelve a la pantalla anterior al deslizar a la derecha', async () => {
    restaurar = simularMovil()
    await clienteEnUnProducto()

    deslizar(60, 60 + DISTANCIA_MINIMA + 20)

    await waitFor(() => expect(ruta()).toBe('/products'))
  })

  it('movil-gesto-atras: no vuelve con un deslizamiento corto, vertical, hacia la izquierda o desde el borde del sistema', async () => {
    restaurar = simularMovil()
    const producto = await clienteEnUnProducto()

    deslizar(60, 60 + DISTANCIA_MINIMA - 10)
    deslizar(60, 60 + DISTANCIA_MINIMA + 20, { dy: 200 })
    deslizar(300, 60)
    deslizar(BORDE_DEL_SISTEMA - 10, 250)

    expect(ruta()).toBe(producto)
  })

  it('movil-gesto-atras: no vuelve si el gesto empieza en un carrusel, un deslizador o un campo', async () => {
    restaurar = simularMovil()
    const producto = await clienteEnUnProducto()
    const carrusel = document.createElement('div')
    carrusel.setAttribute('data-sin-gesto-atras', '')
    const deslizador = document.createElement('input')
    deslizador.type = 'range'
    document.body.append(carrusel, deslizador)

    deslizar(60, 250, { objetivo: carrusel })
    deslizar(60, 250, { objetivo: deslizador })

    expect(ruta()).toBe(producto)
    carrusel.remove()
    deslizador.remove()
  })

  it('movil-gesto-atras: en la primera pantalla no hace nada, para no sacar al cliente de ESIBuy', async () => {
    restaurar = simularMovil()
    await abrirSesionPorApi('cliente@esibuy.test')
    renderApp('/products')
    await enlaceA('/products/')

    deslizar(60, 250)

    expect(ruta()).toBe('/products')
  })

  it('movil-gesto-atras: en escritorio el gesto no se activa', async () => {
    const producto = await clienteEnUnProducto()

    deslizar(60, 250)

    expect(ruta()).toBe(producto)
  })

  it('movil-gesto-atras: el vendedor no tiene el gesto, aunque esté en el móvil', async () => {
    restaurar = simularMovil()
    const user = userEvent.setup()
    await abrirSesionPorApi('vendedor@esibuy.test')
    renderApp('/seller/products')
    await user.click(await enlaceA('/seller/orders'))
    await waitFor(() => expect(ruta()).toBe('/seller/orders'))

    deslizar(60, 250)

    expect(ruta()).toBe('/seller/orders')
  })
})
