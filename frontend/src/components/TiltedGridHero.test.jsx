import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { FluentProvider, webLightTheme } from '@fluentui/react-components'
import TiltedGridHero from './TiltedGridHero'

const IMAGENES = [
  { src: 'https://tienda.test/a.png', alt: 'Producto A' },
  { src: 'https://tienda.test/b.png', alt: 'Producto B' },
]

function renderConTema(ui) {
  return render(<FluentProvider theme={webLightTheme}>{ui}</FluentProvider>)
}

// Las imágenes de la banda hacen de botón para el ratón; la banda es decorativa (aria-hidden) porque el teclado
// y los lectores de pantalla usan la lista de debajo.
const imagenesDeLaBanda = () => screen.getAllByRole('button', { hidden: true })

describe('TiltedGridHero', () => {
  it('HU7-CP07: muestra su contenido por encima de la banda de imágenes', () => {
    renderConTema(
      <TiltedGridHero images={IMAGENES}>
        <h2>Los mejor valorados</h2>
      </TiltedGridHero>,
    )

    expect(screen.getByRole('heading', { name: /mejor valorados/i })).toBeInTheDocument()
  })

  it('HU7-CP07: la banda de imágenes es decorativa y reparte las imágenes recibidas', () => {
    const { container } = renderConTema(<TiltedGridHero images={IMAGENES} />)

    const banda = container.querySelector('[aria-hidden="true"]')
    expect(banda).not.toBeNull()
    const direcciones = new Set([...banda.querySelectorAll('img')].map((imagen) => imagen.getAttribute('src')))
    expect(direcciones).toEqual(new Set(IMAGENES.map((imagen) => imagen.src)))
  })

  it('HU7-CP07: sin imágenes no falla y sigue mostrando su contenido', () => {
    renderConTema(
      <TiltedGridHero images={[]}>
        <p>Sin imágenes</p>
      </TiltedGridHero>,
    )

    expect(screen.getByText('Sin imágenes')).toBeInTheDocument()
  })

  it('HU7-CP07: cada imagen puede llevar un pie (nombre, valoración…) que se dibuja sobre ella', () => {
    renderConTema(
      <TiltedGridHero images={[{ src: 'https://tienda.test/a.png', alt: 'Producto A', caption: <span>Pie de A</span> }]} />,
    )

    expect(screen.getAllByText('Pie de A').length).toBeGreaterThan(0)
  })

  it('HU7-CP08: al pulsar una imagen de la banda avisa con esa imagen', async () => {
    const onSelect = vi.fn()
    renderConTema(<TiltedGridHero images={IMAGENES} onSelect={onSelect} />)

    const pulsada = imagenesDeLaBanda()[0]
    await userEvent.click(pulsada)

    expect(onSelect).toHaveBeenCalledTimes(1)
    expect(onSelect.mock.calls[0][0]).toBe(IMAGENES.find((imagen) => imagen.alt === pulsada.getAttribute('aria-label')))
  })

  it('HU7-CP08: sin onSelect las imágenes de la banda no son botones', () => {
    renderConTema(<TiltedGridHero images={IMAGENES} />)

    expect(screen.queryAllByRole('button', { hidden: true })).toHaveLength(0)
  })
})

// ResizeObserver que los tests disparan a mano, con el tamaño que quieran.
describe('TiltedGridHero: cambio de tamaño de la página', () => {
  let observadores = []
  let original

  class ResizeObserverControlable {
    constructor(callback) {
      this.callback = callback
      observadores.push(this)
    }

    observe() {}

    unobserve() {}

    disconnect() {}
  }

  function redimensionar(width, height) {
    act(() => {
      for (const observador of observadores) observador.callback([{ contentRect: { width, height } }])
    })
  }

  const esperar = (ms) => act(() => vi.advanceTimersByTime(ms))

  beforeEach(() => {
    observadores = []
    original = globalThis.ResizeObserver
    globalThis.ResizeObserver = ResizeObserverControlable
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
    globalThis.ResizeObserver = original
  })

  it('HU7-CP09: al cambiar el tamaño de la página la banda se reinicia, para que las imágenes no se solapen', () => {
    renderConTema(<TiltedGridHero images={IMAGENES} onSelect={vi.fn()} />)
    redimensionar(1200, 500)
    const antes = imagenesDeLaBanda()[0]

    redimensionar(700, 500)
    esperar(300)

    expect(antes.isConnected).toBe(false)
    expect(imagenesDeLaBanda()[0].isConnected).toBe(true)
  })

  it('HU7-CP09: espera a que termine de cambiar el tamaño: varios cambios seguidos reinician una sola vez', () => {
    renderConTema(<TiltedGridHero images={IMAGENES} onSelect={vi.fn()} />)
    redimensionar(1200, 500)
    const antes = imagenesDeLaBanda()[0]

    redimensionar(1100, 500)
    esperar(50)
    redimensionar(1000, 500)
    esperar(50)

    expect(antes.isConnected).toBe(true)
    esperar(300)
    expect(antes.isConnected).toBe(false)
  })

  it('HU7-CP09: si el tamaño no cambia, la banda sigue su curso sin reiniciarse', () => {
    renderConTema(<TiltedGridHero images={IMAGENES} onSelect={vi.fn()} />)
    redimensionar(1200, 500)
    const antes = imagenesDeLaBanda()[0]

    redimensionar(1200, 500)
    esperar(300)

    expect(antes.isConnected).toBe(true)
  })
})

describe('TiltedGridHero: imagen de reserva', () => {
  const RESERVA = 'data:image/svg+xml,reserva'
  const ROTA = 'https://tienda.test/rota.png'

  // La banda no escucha el error en sus <img>: lo detecta al precargar cada imagen con new Image(). Los tests se
  // quedan con esas precargas para hacerlas fallar como lo haría el navegador.
  // Image se restaura a mano: vi.unstubAllGlobals() quitaría también los dobles globales de setup.js (ResizeObserver)
  const ImagenDelNavegador = globalThis.Image
  let precargadas

  beforeEach(() => {
    precargadas = []
    globalThis.Image = function ImagenPrecargada() {
      const imagen = new ImagenDelNavegador()
      precargadas.push(imagen)
      return imagen
    }
  })

  afterEach(() => {
    globalThis.Image = ImagenDelNavegador
  })

  const fallarPrecargas = () => precargadas.forEach((imagen) => fireEvent.error(imagen))
  // Al cambiar a la de reserva, cada <img> es un elemento nuevo: se vuelven a buscar en cada comprobación
  const direcciones = (container) => [...container.querySelectorAll('img')].map((imagen) => imagen.getAttribute('src'))

  it('imagenes-tops: si una imagen no carga se ve la de reserva, una sola vez', () => {
    const { container } = renderConTema(<TiltedGridHero images={[{ src: ROTA, alt: 'Rota' }]} fallbackSrc={RESERVA} />)
    expect(direcciones(container).length).toBeGreaterThan(0)
    expect(precargadas.length).toBeGreaterThan(0)

    fallarPrecargas()
    expect(direcciones(container).every((src) => src === RESERVA)).toBe(true)

    // Si también fallase la de reserva, no se vuelve a cambiar (sin bucle)
    fireEvent.error(container.querySelector('img'))
    fallarPrecargas()
    expect(direcciones(container).every((src) => src === RESERVA)).toBe(true)
  })

  it('imagenes-tops: sin imagen de reserva, una imagen rota se deja como está', () => {
    const { container } = renderConTema(<TiltedGridHero images={[{ src: ROTA }]} />)

    fallarPrecargas()
    fireEvent.error(container.querySelector('img'))

    expect(direcciones(container).every((src) => src === ROTA)).toBe(true)
  })
})
