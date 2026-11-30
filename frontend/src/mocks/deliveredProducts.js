const comprasEntregadasIniciales = () => new Map([['u-3', new Set(['p-24'])]])

let productosEntregadosPorCliente = comprasEntregadasIniciales()

export function resetDeliveredProductsMock() {
  productosEntregadosPorCliente = comprasEntregadasIniciales()
}

export function registrarProductosEntregados(clienteId, productoIds) {
  const productos = productosEntregadosPorCliente.get(clienteId) ?? new Set()
  productoIds.forEach((productoId) => productos.add(productoId))
  productosEntregadosPorCliente.set(clienteId, productos)
}

export function haEntregadoProducto(clienteId, productoId) {
  return productosEntregadosPorCliente.get(clienteId)?.has(productoId) ?? false
}
