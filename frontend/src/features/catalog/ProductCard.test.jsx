import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { conCarrito } from '../../test/cart'
import { renderWithProviders } from '../../test/utils'
import ProductCard from './ProductCard'

const PRODUCTO = {
  id: 'p-1',
  nombre: 'Teclado mecánico',
  imagen: 'https://tienda.test/teclado.png',
  categoriaId: 'cat-1',
  vendedor: { id: 'u-2', nombreComercial: 'TecnoVera' },
  precio: 89.5,
  descuento: null,
  precioFinal: 89.5,
  stock: 12,
  disponible: true,
  valoracion: 4.5,
  numValoraciones: 12,
}

const pintar = (producto = PRODUCTO, carrito = {}, categoryName = 'Tecnología') =>
  renderWithProviders(conCarrito(<ProductCard product={producto} categoryName={categoryName} />, carrito))

describe('ProductCard', () => {
  it('HU7-CP02: muestra el nombre, la imagen y la categoría del producto', () => {
    pintar()

    expect(screen.getByText('Teclado mecánico')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Teclado mecánico' })).toHaveAttribute('src', PRODUCTO.imagen)
    expect(screen.getByText('Tecnología')).toBeInTheDocument()
  })

  it('HU7-CP02: muestra la valoración en estrellas y cuántas valoraciones tiene', () => {
    pintar()

    expect(screen.getByRole('img', { name: /valoración: 4,5 de 5/i })).toBeInTheDocument()
    expect(screen.getByText('4,5')).toBeInTheDocument()
    expect(screen.getByText('(12)')).toBeInTheDocument()
  })

  it('HU7-CP02: un producto sin valoraciones lo indica en lugar de mostrar estrellas', () => {
    pintar({ ...PRODUCTO, valoracion: null, numValoraciones: 0 })

    expect(screen.getByText(/sin valoraciones/i)).toBeInTheDocument()
    expect(screen.queryByRole('img', { name: /valoración:/i })).not.toBeInTheDocument()
  })

  it('HU7-CP02: un producto sin imagen muestra un marcador en su lugar', () => {
    pintar({ ...PRODUCTO, imagen: '' })

    expect(screen.queryByRole('img', { name: 'Teclado mecánico' })).not.toBeInTheDocument()
    expect(screen.getByRole('img', { name: /sin imagen/i })).toBeInTheDocument()
  })

  it('HU8-CP06: la tarjeta es un enlace al detalle del producto', () => {
    pintar()

    expect(screen.getByRole('link', { name: /^(?!valorar ).*teclado mecánico/i })).toHaveAttribute('href', '/products/p-1')
  })

  it('HU8-CP06: el identificador del producto se codifica en la dirección', () => {
    pintar({ ...PRODUCTO, id: 'a/b c' })

    expect(screen.getByRole('link', { name: /^(?!valorar ).*teclado mecánico/i })).toHaveAttribute('href', '/products/a%2Fb%20c')
  })

  it('HU7-CP02: si no se conoce la categoría muestra un guion', () => {
    pintar(PRODUCTO, {}, null)

    expect(screen.getByText('—')).toBeInTheDocument()
  })

  it('HU9-CP01: la tarjeta muestra el precio del producto', () => {
    pintar()

    expect(screen.getByText(/89,50/)).toBeInTheDocument()
  })

  it('HU9-CP01: con descuento muestra el precio final, el original tachado y el porcentaje', () => {
    pintar({ ...PRODUCTO, precio: 59.9, descuento: { porcentaje: 10 }, precioFinal: 53.91 })

    expect(screen.getByText(/53,91/)).toBeInTheDocument()
    expect(screen.getByText(/59,90/).closest('s')).not.toBeNull()
    expect(screen.getByText('-10 %')).toBeInTheDocument()
  })

  it('HU9-CP02: la tarjeta tiene un botón para añadir una unidad al carrito', async () => {
    const add = vi.fn().mockResolvedValue(undefined)
    pintar(PRODUCTO, { add })

    await userEvent.click(screen.getByRole('button', { name: /añadir al carrito/i }))

    expect(add).toHaveBeenCalledWith('p-1', 1)
  })

  it('HU9-CP29: la tarjeta dice cuántas unidades quedan en stock', () => {
    pintar()

    expect(screen.getByText(/quedan 12 unidades/i)).toBeInTheDocument()
  })

  it('HU9-CP29: se puede elegir cuántas unidades añadir, sin pasar del stock, y se añade esa cantidad', async () => {
    const add = vi.fn().mockResolvedValue(undefined)
    pintar({ ...PRODUCTO, stock: 3 }, { add })

    await userEvent.click(screen.getByRole('button', { name: /aumentar cantidad/i }))
    await userEvent.click(screen.getByRole('button', { name: /aumentar cantidad/i }))

    expect(screen.getByLabelText('Cantidad de Teclado mecánico')).toHaveTextContent('3')
    expect(screen.getByRole('button', { name: /aumentar cantidad/i })).toBeDisabled()

    await userEvent.click(screen.getByRole('button', { name: /añadir al carrito/i }))

    expect(add).toHaveBeenCalledWith('p-1', 3)
  })

  it('HU9-CP30: lo que ya hay en el carrito se descuenta de lo que se puede añadir y se puede cambiar o quitar', async () => {
    const setQuantity = vi.fn().mockResolvedValue(undefined)
    const remove = vi.fn().mockResolvedValue(undefined)
    const cart = {
      grupos: [
        {
          vendedor: { id: 'u-2', nombreComercial: 'TecnoVera' },
          total: 179,
          lineas: [{ productoId: 'p-1', nombre: 'Teclado mecánico', cantidad: 2, stock: 12, precioUnitario: 89.5, subtotal: 179 }],
        },
      ],
      totalProductos: 2,
      total: 179,
    }
    pintar(PRODUCTO, { cart, setQuantity, remove })

    expect(screen.getByText(/en tu carrito: 2/i)).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: /aumentar cantidad/i }))
    expect(setQuantity).toHaveBeenCalledWith('p-1', 3)

    await userEvent.click(screen.getByRole('button', { name: /quitar del carrito/i }))
    expect(remove).toHaveBeenCalledWith('p-1')
  })

  it('HU9-CP30: si ya tienes en el carrito todo el stock no ofrece añadir más', () => {
    const cart = {
      grupos: [
        {
          vendedor: { id: 'u-2', nombreComercial: 'TecnoVera' },
          total: 1074,
          lineas: [{ productoId: 'p-1', nombre: 'Teclado mecánico', cantidad: 12, stock: 12, precioUnitario: 89.5, subtotal: 1074 }],
        },
      ],
      totalProductos: 12,
      total: 1074,
    }
    pintar(PRODUCTO, { cart })

    expect(screen.queryByRole('button', { name: /^añadir al carrito/i })).not.toBeInTheDocument()
    expect(screen.getByText(/ya tienes en el carrito todo el stock/i)).toBeInTheDocument()
  })

  it('HU9-CP31: un producto agotado dice «Agotado» y no «No disponible»', () => {
    pintar({ ...PRODUCTO, stock: 0 })

    expect(screen.getByRole('button', { name: /agotado/i })).toBeDisabled()
    expect(screen.queryByText(/no disponible/i)).not.toBeInTheDocument()
  })

  it('HU9-CP02: el botón no forma parte del enlace, así que añadir no abre el detalle', () => {
    pintar()

    expect(screen.getByRole('button', { name: /añadir al carrito/i }).closest('a')).toBeNull()
    expect(screen.getByRole('link', { name: /^(?!valorar ).*teclado mecánico/i })).not.toHaveTextContent(/añadir/i)
  })
})

describe('ProductCard (HU14): favoritos', () => {
  const pintarConFavoritos = (producto = PRODUCTO, props = {}) =>
    renderWithProviders(
      conCarrito(
        <ProductCard
          product={producto}
          categoryName="Tecnología"
          onAddFavorite={vi.fn().mockResolvedValue(undefined)}
          {...props}
        />,
      ),
    )

  it('HU14-CP21: la tarjeta tiene un corazón para añadir el producto a favoritos, fuera del enlace al detalle', () => {
    pintarConFavoritos()

    const corazon = screen.getByRole('button', { name: 'Añadir Teclado mecánico a favoritos' })
    expect(corazon).toBeEnabled()
    expect(corazon.closest('a')).toBeNull()
  })

  it('HU14-CP21: un producto agotado también se puede añadir a favoritos', () => {
    pintarConFavoritos({ ...PRODUCTO, stock: 0 })

    expect(screen.getByRole('button', { name: /a favoritos/i })).toBeEnabled()
  })

  it('HU14-CP21: un producto no disponible no tiene el corazón', () => {
    pintarConFavoritos({ ...PRODUCTO, disponible: false })

    expect(screen.queryByRole('button', { name: /favoritos/i })).not.toBeInTheDocument()
  })

  it('HU14-CP21: sin onAddFavorite la tarjeta no ofrece favoritos', () => {
    pintar()

    expect(screen.queryByRole('button', { name: /favoritos/i })).not.toBeInTheDocument()
  })

  it('HU14-CP22: al pulsar el corazón pide añadir ese producto a favoritos', async () => {
    const onAddFavorite = vi.fn().mockResolvedValue(undefined)
    pintarConFavoritos(PRODUCTO, { onAddFavorite })

    await userEvent.click(screen.getByRole('button', { name: 'Añadir Teclado mecánico a favoritos' }))

    expect(onAddFavorite).toHaveBeenCalledWith('p-1')
  })

  it('HU14-CP22: mientras se añade, el corazón queda deshabilitado', async () => {
    pintarConFavoritos(PRODUCTO, { onAddFavorite: vi.fn(() => new Promise(() => {})) })

    await userEvent.click(screen.getByRole('button', { name: 'Añadir Teclado mecánico a favoritos' }))

    expect(screen.getByRole('button', { name: 'Añadir Teclado mecánico a favoritos' })).toBeDisabled()
  })

  it('HU14-CP22: un producto que ya está en favoritos tiene el corazón relleno para quitarlo', () => {
    pintarConFavoritos(PRODUCTO, { favorite: true, onRemoveFavorite: vi.fn().mockResolvedValue(undefined) })

    const corazon = screen.getByRole('button', { name: 'Quitar Teclado mecánico de favoritos' })
    expect(corazon).toBeEnabled()
    expect(corazon).toHaveAttribute('title', 'Quitar de favoritos')
    expect(screen.queryByRole('button', { name: /añadir .* a favoritos/i })).not.toBeInTheDocument()
  })

  it.each([
    ['el producto ya no está disponible (404)', { status: 404, code: 'PRODUCT_NOT_FOUND' }, 'Este producto ya no está disponible.'],
    ['falla por otro motivo', { status: 500 }, 'No se ha podido añadir a favoritos. Inténtalo de nuevo.'],
  ])('HU14-CP24: si %s, la tarjeta lo avisa y el corazón se puede volver a pulsar', async (_caso, error, mensaje) => {
    pintarConFavoritos(PRODUCTO, { onAddFavorite: vi.fn().mockRejectedValue(error) })

    await userEvent.click(screen.getByRole('button', { name: 'Añadir Teclado mecánico a favoritos' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(mensaje)
    expect(screen.getByRole('button', { name: 'Añadir Teclado mecánico a favoritos' })).toBeEnabled()
  })

  it('HU14-CP24: al volver a pulsar el corazón desaparece el aviso anterior', async () => {
    const onAddFavorite = vi.fn().mockRejectedValueOnce({ status: 500 }).mockResolvedValueOnce(undefined)
    pintarConFavoritos(PRODUCTO, { onAddFavorite })
    const corazon = () => screen.getByRole('button', { name: 'Añadir Teclado mecánico a favoritos' })

    await userEvent.click(corazon())
    await screen.findByRole('alert')
    await userEvent.click(corazon())

    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(onAddFavorite).toHaveBeenCalledTimes(2)
  })

  it('HU14-CP37: al pulsar el corazón relleno pide quitar ese producto de favoritos', async () => {
    const onRemoveFavorite = vi.fn().mockResolvedValue(undefined)
    pintarConFavoritos(PRODUCTO, { favorite: true, onRemoveFavorite })

    await userEvent.click(screen.getByRole('button', { name: 'Quitar Teclado mecánico de favoritos' }))

    expect(onRemoveFavorite).toHaveBeenCalledWith('p-1')
  })

  it('HU14-CP37: mientras se quita, el corazón queda deshabilitado', async () => {
    pintarConFavoritos(PRODUCTO, { favorite: true, onRemoveFavorite: vi.fn(() => new Promise(() => {})) })

    await userEvent.click(screen.getByRole('button', { name: 'Quitar Teclado mecánico de favoritos' }))

    expect(screen.getByRole('button', { name: 'Quitar Teclado mecánico de favoritos' })).toBeDisabled()
  })

  it('HU14-CP37: si no se puede quitar, la tarjeta lo avisa y el corazón se puede volver a pulsar', async () => {
    pintarConFavoritos(PRODUCTO, { favorite: true, onRemoveFavorite: vi.fn().mockRejectedValue({ status: 500 }) })

    await userEvent.click(screen.getByRole('button', { name: 'Quitar Teclado mecánico de favoritos' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('No se ha podido quitar de favoritos. Inténtalo de nuevo.')
    expect(screen.getByRole('button', { name: 'Quitar Teclado mecánico de favoritos' })).toBeEnabled()
  })
})

// Guardar en una lista de deseos (AB#528): un botón aparte del corazón, que abre el selector de listas de la página
describe('ProductCard (AB#528): listas de deseos', () => {
  const pintarConListas = (producto = PRODUCTO, props = {}) =>
    renderWithProviders(
      conCarrito(<ProductCard product={producto} categoryName="Tecnología" onSaveToList={vi.fn()} {...props} />),
    )

  it('HU528-CP36: la tarjeta tiene un botón para guardar el producto en una lista, fuera del enlace y aparte del corazón', async () => {
    const onSaveToList = vi.fn()
    const onAddFavorite = vi.fn()
    pintarConListas(PRODUCTO, { onSaveToList, onAddFavorite })

    const boton = screen.getByRole('button', { name: 'Guardar Teclado mecánico en una lista' })
    expect(boton.closest('a')).toBeNull()
    await userEvent.click(boton)

    expect(onSaveToList).toHaveBeenCalledWith(PRODUCTO)
    expect(onAddFavorite).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Añadir Teclado mecánico a favoritos' })).toBeInTheDocument()
  })

  it('HU528-CP36: si el producto ya está en alguna lista, el botón lo indica', () => {
    pintarConListas(PRODUCTO, { inList: true })

    expect(screen.getByRole('button', { name: 'Cambiar las listas de Teclado mecánico' })).toHaveAttribute(
      'title',
      'Guardado en una lista',
    )
  })

  it('HU528-CP36: un producto no disponible no se puede guardar en una lista', () => {
    pintarConListas({ ...PRODUCTO, disponible: false })

    expect(screen.queryByRole('button', { name: /lista/i })).not.toBeInTheDocument()
  })
})
