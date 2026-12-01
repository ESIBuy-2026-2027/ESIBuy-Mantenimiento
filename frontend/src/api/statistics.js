import { request } from './client'

const esObjeto = (valor) => valor !== null && typeof valor === 'object' && !Array.isArray(valor)
const esNumero = Number.isFinite
const esCadena = (valor) => typeof valor === 'string'

function esProductoMasVendido(producto, conImagen = false) {
  return esObjeto(producto)
    && esCadena(producto.productoId)
    && esCadena(producto.nombre)
    && (!conImagen || esCadena(producto.imagen))
    && Number.isInteger(producto.unidades)
    && esNumero(producto.ingresos)
}

function esProductoMasVendidoAdmin(producto) {
  return esProductoMasVendido(producto, true) && esCadena(producto.nombreVendedor)
}

function esPuntoEvolucion(punto) {
  return esObjeto(punto)
    && /^\d{4}-\d{2}-\d{2}$/.test(punto.fecha)
    && Number.isInteger(punto.pedidos)
    && Number.isInteger(punto.unidades)
    && esNumero(punto.ingresos)
}

function esPuntuacion(puntuacion) {
  return esObjeto(puntuacion)
    && Number.isInteger(puntuacion.puntuacion)
    && puntuacion.puntuacion >= 1
    && puntuacion.puntuacion <= 5
    && Number.isInteger(puntuacion.numero)
    && esNumero(puntuacion.porcentaje)
}

function esProductoMejorValorado(producto) {
  return esObjeto(producto)
    && esCadena(producto.productoId)
    && esCadena(producto.nombre)
    && esCadena(producto.imagen)
    && esNumero(producto.media)
    && Number.isInteger(producto.numeroValoraciones)
}

function esProductoMejorValoradoAdmin(producto) {
  return esProductoMejorValorado(producto) && esCadena(producto.nombreVendedor)
}

function esValoracionPorProducto(producto) {
  return esObjeto(producto)
    && esCadena(producto.productoId)
    && esCadena(producto.nombre)
    && esNumero(producto.media)
    && Number.isInteger(producto.numero)
}

function esProductoValoradoVendedor(producto) {
  return esObjeto(producto)
    && esCadena(producto.productoId)
    && esCadena(producto.nombre)
    && esCadena(producto.imagen)
    && esNumero(producto.media)
    && Number.isInteger(producto.numero)
}

function esVendedorMejorValorado(vendedor) {
  return esObjeto(vendedor)
    && esCadena(vendedor.vendedorId)
    && esCadena(vendedor.nombreComercial)
    && esNumero(vendedor.media)
    && Number.isInteger(vendedor.numeroValoraciones)
}

function esProductoEnAlertaStock(producto) {
  return esObjeto(producto)
    && typeof producto.productoId === 'string'
    && typeof producto.nombre === 'string'
    && Number.isInteger(producto.stock)
}

function esProductoEnAlertaStockAdmin(producto) {
  return esProductoEnAlertaStock(producto) && esCadena(producto.nombreVendedor)
}

function respuestaDeEstadisticasValida(data) {
  const ventas = data?.ventas
  const valoraciones = data?.valoraciones
  const stock = data?.stock

  return esObjeto(data)
    && data.periodo === 'TODO_EL_PERIODO'
    && esObjeto(ventas)
    && Number.isInteger(ventas.pedidos)
    && Number.isInteger(ventas.unidadesVendidas)
    && esNumero(ventas.ingresos)
    && ventas.granularidad === 'DIA'
    && Array.isArray(ventas.evolucion)
    && ventas.evolucion.every(esPuntoEvolucion)
    && Array.isArray(ventas.masVendidos)
    && ventas.masVendidos.every((producto) => esProductoMasVendido(producto, true))
    && Array.isArray(ventas.menosVendidos)
    && ventas.menosVendidos.every((producto) => esProductoMasVendido(producto, true))
    && esObjeto(valoraciones)
    && (valoraciones.media === null || esNumero(valoraciones.media))
    && Number.isInteger(valoraciones.total)
    && Array.isArray(valoraciones.porProducto)
    && valoraciones.porProducto.every(esValoracionPorProducto)
    && Array.isArray(valoraciones.mejorValorados)
    && valoraciones.mejorValorados.every(esProductoValoradoVendedor)
    && Array.isArray(valoraciones.peorValorados)
    && valoraciones.peorValorados.every(esProductoValoradoVendedor)
    && Array.isArray(valoraciones.distribucion)
    && valoraciones.distribucion.length === 5
    && valoraciones.distribucion.every(esPuntuacion)
    && esObjeto(stock)
    && Number.isInteger(stock.productos)
    && Number.isInteger(stock.sinStock)
    && Number.isInteger(stock.stockBajo)
    && Number.isInteger(stock.noDisponibles)
    && Array.isArray(stock.productosConStockBajo)
    && stock.productosConStockBajo.every(esProductoEnAlertaStock)
    && Array.isArray(stock.productosSinStock)
    && stock.productosSinStock.every(esProductoEnAlertaStock)
}

// Estadísticas del vendedor en sesión (HU17), sin contar los pedidos cancelados. El backend lo
// deduce de la sesión, así que no se envía ningún identificador. Cada ranking contiene hasta 10 productos;
// `menosVendidos` también incluye los productos sin ventas y los rankings de valoración solo los valorados.
// `stock` incluye el detalle de los productos con stock bajo y sin stock.
export function getSellerStatistics(
  periodo = 'TODO_EL_PERIODO',
  zonaHoraria = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
) {
  const query = new URLSearchParams({ periodo, zonaHoraria })
  return request(`/api/seller/statistics?${query}`).then((data) => {
    if (!respuestaDeEstadisticasValida(data)) {
      throw new TypeError('El endpoint de estadísticas devolvió una respuesta con un formato inválido.')
    }
    return data
  })
}

function respuestaDeEstadisticasAdminValida(data) {
  const ventas = data?.ventas
  const valoraciones = data?.valoraciones
  const stock = data?.stock

  return esObjeto(data)
    && Array.isArray(data.productosMasVendidos)
    && data.productosMasVendidos.every(esProductoMasVendidoAdmin)
    && Array.isArray(data.productosMejorValorados)
    && data.productosMejorValorados.every(esProductoMejorValoradoAdmin)
    && Array.isArray(data.vendedoresMejorValorados)
    && data.vendedoresMejorValorados.every(esVendedorMejorValorado)
    && esObjeto(ventas)
    && Number.isInteger(ventas.pedidos)
    && Number.isInteger(ventas.unidadesVendidas)
    && esNumero(ventas.ingresos)
    && Array.isArray(ventas.evolucion)
    && ventas.evolucion.every(esPuntoEvolucion)
    && esObjeto(valoraciones)
    && (valoraciones.media === null || esNumero(valoraciones.media))
    && Number.isInteger(valoraciones.total)
    && Array.isArray(valoraciones.distribucion)
    && valoraciones.distribucion.length === 5
    && valoraciones.distribucion.every(esPuntuacion)
    && esObjeto(stock)
    && Number.isInteger(stock.productos)
    && Number.isInteger(stock.sinStock)
    && Number.isInteger(stock.stockBajo)
    && Number.isInteger(stock.noDisponibles)
    && Array.isArray(stock.productosConStockBajo)
    && stock.productosConStockBajo.every(esProductoEnAlertaStockAdmin)
    && Array.isArray(stock.productosSinStock)
    && stock.productosSinStock.every(esProductoEnAlertaStockAdmin)
}

export function getAdminStatistics(zonaHoraria = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC') {
  const query = new URLSearchParams({ zonaHoraria })
  return request(`/api/admin/statistics?${query}`).then((data) => {
    if (!respuestaDeEstadisticasAdminValida(data)) {
      throw new TypeError(
        'El endpoint de estadísticas del administrador devolvió una respuesta con un formato inválido.',
      )
    }
    return data
  })
}
