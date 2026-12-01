import { describe, it, expect } from 'vitest'
import { screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { abrirSesionPorApi, renderApp } from '../test/renderApp'
import { server } from '../mocks/server'

async function abrirEstadisticasAdmin() {
  await abrirSesionPorApi('admin@esibuy.test')
  return renderApp('/admin/statistics')
}

describe('AdminStatisticsPage', () => {
  it('HU546-CP03: el administrador ve los tres rankings globales', async () => {
    await abrirEstadisticasAdmin()

    expect(await screen.findByRole('heading', { level: 1, name: /estadísticas de la plataforma/i }))
      .toBeInTheDocument()
    const rankings = await screen.findByRole('region', { name: /rankings globales/i })
    expect(within(rankings).getByRole('heading', { level: 3, name: /productos más vendidos/i })).toBeInTheDocument()
    expect(within(rankings).getAllByText('Auriculares inalámbricos')).toHaveLength(2)
    expect(within(rankings).getAllByText('Vendedor: TecnoVera')).toHaveLength(4)
    expect(within(rankings).getByRole('heading', { level: 3, name: /productos mejor valorados/i })).toBeInTheDocument()
    expect(within(rankings).getAllByText('Teclado mecánico')).toHaveLength(2)
    expect(within(rankings).getByRole('heading', { level: 3, name: /vendedores mejor valorados/i })).toBeInTheDocument()
    expect(within(rankings).getByText('TecnoVera')).toBeInTheDocument()
  })

  it('HU519-CP03: el Top 10 de ventas muestra el nombre y las unidades del producto', async () => {
    await abrirEstadisticasAdmin()

    const ventas = await screen.findByRole('region', { name: /top 10 productos más vendidos/i })
    expect(within(ventas).getByText('Auriculares inalámbricos')).toBeInTheDocument()
    expect(within(ventas).getAllByText('Vendedor: TecnoVera')).toHaveLength(2)
    expect(within(ventas).getByText('12')).toBeInTheDocument()
  })

  it('HU520-CP03: el Top 10 de productos muestra la media y el número de valoraciones', async () => {
    await abrirEstadisticasAdmin()

    const mejorValorados = await screen.findByRole('region', { name: /top 10 productos mejor valorados/i })
    expect(within(mejorValorados).getByText('4,8 (6)')).toBeInTheDocument()
    expect(within(mejorValorados).getAllByText('Vendedor: TecnoVera')).toHaveLength(2)
  })

  it('HU521-CP03: el Top 10 de vendedores muestra el nombre comercial y su media', async () => {
    await abrirEstadisticasAdmin()

    const vendedores = await screen.findByRole('region', { name: /top 10 vendedores mejor valorados/i })
    expect(within(vendedores).getByText('TecnoVera')).toBeInTheDocument()
    expect(within(vendedores).getByText('4,6 (10)')).toBeInTheDocument()
  })

  it('HU546-CP06: muestra los KPI, los gráficos y las imágenes de los productos', async () => {
    await abrirEstadisticasAdmin()

    expect(await screen.findByRole('region', { name: 'Indicadores clave' })).toBeInTheDocument()
    expect(screen.getByText('14')).toBeInTheDocument()
    expect(screen.getByText('21')).toBeInTheDocument()
    const evolucion = screen.getByRole('region', { name: 'Evolución de ventas' })
    expect(within(evolucion).getByText(/^Unidades vendidas por día:/)).toHaveTextContent(/: \d+ unidades/)
    expect(screen.getByRole('progressbar', { name: '5 estrellas' })).toHaveAttribute('value', '50')
    const ventas = screen.getByRole('region', { name: /top 10 productos más vendidos/i })
    const [primero] = within(ventas).getAllByRole('listitem')
    expect(primero).toHaveTextContent('Auriculares inalámbricos')
    // Las imágenes de los productos son decorativas (alt vacío): no tienen rol por el que buscarlas
    expect(primero.querySelector('img').getAttribute('src')).toContain('data:image/svg+xml')
  })

  it('HU546-CP07: muestra el inventario global y los estados vacíos de alertas de stock', async () => {
    await abrirEstadisticasAdmin()

    const stock = await screen.findByRole('region', { name: 'Stock global' })
    expect(within(stock).getByText('16')).toBeInTheDocument()
    expect(within(stock).getByText('No hay productos con stock bajo en la plataforma.')).toBeInTheDocument()
    const productosSinStock = within(stock).getByRole('table', { name: 'Productos sin stock' })
    expect(within(productosSinStock).getByText('Teclado mecánico')).toBeInTheDocument()
    expect(within(productosSinStock).getByText('TecnoVera')).toBeInTheDocument()
    expect(within(stock).getByText('Se considera stock bajo tener entre 1 y 5 unidades.')).toBeInTheDocument()
  })

  it('HU546-CP04: sin datos muestra un estado vacío en cada ranking', async () => {
    await abrirSesionPorApi('admin@esibuy.test')
    server.use(
      http.get('/api/admin/statistics', () =>
        HttpResponse.json({
          productosMasVendidos: [],
          productosMejorValorados: [],
          vendedoresMejorValorados: [],
          ventas: { pedidos: 0, unidadesVendidas: 0, ingresos: 0, evolucion: [] },
          valoraciones: {
            media: null,
            total: 0,
            distribucion: [1, 2, 3, 4, 5].map((puntuacion) => ({
              puntuacion,
              numero: 0,
              porcentaje: 0,
            })),
          },
          stock: {
            productos: 0,
            sinStock: 0,
            stockBajo: 0,
            noDisponibles: 0,
            productosConStockBajo: [],
            productosSinStock: [],
          },
        }),
      ),
    )
    renderApp('/admin/statistics')

    expect(await screen.findByRole('heading', { level: 4, name: 'Sin datos de ventas' })).toBeInTheDocument()
    expect(screen.getAllByRole('heading', { level: 4, name: 'Sin valoraciones' })).toHaveLength(3)
  })
})
