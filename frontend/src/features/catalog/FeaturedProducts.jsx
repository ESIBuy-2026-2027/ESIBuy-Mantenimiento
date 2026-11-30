import { useCallback, useState } from 'react'
import { getFeaturedProducts, getMostSoldProducts } from '../../api/products'
import { useApiQuery } from '../../hooks/useApiQuery'
import FeaturedShowcase from './FeaturedShowcase'

const LIMITE_DESTACADOS = 10
const MINIMO_VALORADOS = 3

export default function FeaturedProducts() {
  const [ranking, setRanking] = useState('valorados')
  const valoradosFetcher = useCallback(() => getFeaturedProducts(LIMITE_DESTACADOS), [])
  const masVendidosFetcher = useCallback(() => getMostSoldProducts(), [])
  const valoradosQuery = useApiQuery(valoradosFetcher)
  const masVendidosQuery = useApiQuery(masVendidosFetcher)
  const valorados = (valoradosQuery.data ?? []).filter((product) => product.valoracion !== null)
  const masVendidos = (masVendidosQuery.data ?? []).map((product) => ({
    id: product.productoId,
    nombre: product.nombre,
    imagen: product.imagen,
    unidades: product.unidades,
  }))

  if (valorados.length < MINIMO_VALORADOS && masVendidos.length === 0) return null

  const productos = ranking === 'valorados' ? valorados : masVendidos
  const failed = ranking === 'valorados' ? valoradosQuery.failed : masVendidosQuery.failed

  return (
    <FeaturedShowcase
      products={productos}
      ranking={ranking}
      failed={failed}
      onRankingChange={setRanking}
    />
  )
}
