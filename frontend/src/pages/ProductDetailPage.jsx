import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation, useParams } from 'react-router-dom'
import {
  Button,
  MessageBar,
  MessageBarActions,
  MessageBarBody,
  SkeletonItem,
  Skeleton,
  makeStyles,
  tokens,
} from '@fluentui/react-components'
import { ArrowLeft20Regular, BoxSearch24Regular } from '@fluentui/react-icons'
import { addFavoriteCategory, getPreferences, removeFavoriteCategory } from '../api/preferences'
import { getCatalogProduct, getProductReviews, getProductReviewStatus } from '../api/products'
import EmptyState from '../components/EmptyState'
import LinkButton from '../components/LinkButton'
import FavoriteCategoryButton from '../features/catalog/FavoriteCategoryButton'
import ProductDetail from '../features/catalog/ProductDetail'
import WishlistPickerDialog from '../features/wishlist/WishlistPickerDialog'
import { useApiQuery } from '../hooks/useApiQuery'
import { useCategories } from '../hooks/useCategories'
import { useFavoriteProducts } from '../hooks/useFavoriteProducts'
import { useWishlists } from '../hooks/useWishlists'
import { PATHS } from '../routes/paths'
import PropTypes from 'prop-types'

const NOT_FOUND = 404

const useStyles = makeStyles({
  page: {
    width: '100%',
    maxWidth: '1100px',
    margin: '0 auto',
    boxSizing: 'border-box',
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXL,
    padding: `${tokens.spacingVerticalXL} ${tokens.spacingHorizontalL} ${tokens.spacingVerticalXXXL}`,
  },
  back: {
    alignSelf: 'flex-start',
  },
  skeleton: {
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1fr)',
    gap: tokens.spacingVerticalXXL,
    '@media (min-width: 860px)': {
      gridTemplateColumns: 'minmax(0, 1.1fr) minmax(0, 1fr)',
      gap: tokens.spacingHorizontalXXXL,
    },
  },
  skeletonImage: {
    aspectRatio: '4 / 3',
    height: 'auto',
    borderRadius: tokens.borderRadiusXXLarge,
  },
  skeletonInfo: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalM,
  },
  hidden: {
    position: 'absolute',
    width: '1px',
    height: '1px',
    overflow: 'hidden',
    clip: 'rect(0 0 0 0)',
    whiteSpace: 'nowrap',
  },
})

// Esqueleto de la página mientras llega el producto: respeta el reparto de la vista para que no salte al cargar.
function DetailSkeleton({ styles }) {
  return (
    <output aria-busy="true">
      <span className={styles.hidden}>Cargando producto…</span>
      <Skeleton aria-hidden="true" className={styles.skeleton}>
        <SkeletonItem className={styles.skeletonImage} />
        <div className={styles.skeletonInfo}>
          <SkeletonItem size={12} style={{ width: '30%' }} />
          <SkeletonItem size={40} style={{ width: '85%' }} />
          <SkeletonItem size={16} style={{ width: '45%' }} />
          <SkeletonItem size={16} style={{ width: '35%' }} />
          <SkeletonItem size={72} />
          <SkeletonItem size={16} />
          <SkeletonItem size={16} style={{ width: '90%' }} />
          <SkeletonItem size={16} style={{ width: '70%' }} />
        </div>
      </Skeleton>
    </output>
  )
}

DetailSkeleton.propTypes = {
  styles: PropTypes.objectOf(PropTypes.string).isRequired,
}

// Detalle de un producto para el cliente (HU8). El producto se pide al backend por su identificador (404 si no existe
// o no está disponible); la categoría llega como identificador y se muestra con su nombre.
export default function ProductDetailPage() {
  const styles = useStyles()
  const { id } = useParams()
  const location = useLocation()
  const fetcher = useCallback(() => getCatalogProduct(id), [id])
  const { data: product, error, failed, retry } = useApiQuery(fetcher)
  // Las valoraciones (HU13) se piden aparte: si fallan, el producto se sigue viendo
  const reviewsFetcher = useCallback(() => getProductReviews(id), [id])
  const { data: reviews, failed: reviewsFailed, retry: retryReviews } = useApiQuery(reviewsFetcher)
  // El estado determina si el cliente puede enviar una valoración (CLI-04).
  const reviewStatusFetcher = useCallback(() => getProductReviewStatus(id), [id])
  const { data: reviewStatus, failed: reviewStatusFailed, retry: retryReviewStatus } = useApiQuery(reviewStatusFetcher)
  const { categories } = useCategories()
  // Los favoritos (HU14) y las listas de deseos (PBI 534) van por separado (AB#528)
  const { favoritos, anadirFavorito, quitarFavorito } = useFavoriteProducts()
  const { listas, listasFallidas, recargarListas, cambiarListas, enAlgunaLista } = useWishlists()
  const [selectorAbierto, setSelectorAbierto] = useState(false)

  useEffect(() => {
    if (!product || !location.hash) return
    document.getElementById(location.hash.slice(1))?.scrollIntoView({ block: 'start' })
  }, [location.hash, product])

  // Categorías favoritas del cliente (AB#528), para saber si ya lo es la del producto. Como con los favoritos, si no se
  // pueden leer se ofrece añadirla, que no es un error si ya lo era.
  const [categoriasFavoritas, setCategoriasFavoritas] = useState(() => new Set())
  const categoriasCambiadas = useRef(false)

  const guardarCategoria = async (peticion) => {
    const { categorias } = await peticion
    categoriasCambiadas.current = true
    setCategoriasFavoritas(new Set(categorias))
  }

  const notFound = failed && error?.status === NOT_FOUND
  // Solo las activas están en el listado: una categoría inactiva no se puede añadir a favoritas
  const category = categories.find(({ id: categoryId }) => categoryId === product?.categoriaId)

  useEffect(() => {
    let cancelled = false
    getPreferences()
      .then(({ categorias }) => {
        if (!cancelled && !categoriasCambiadas.current) setCategoriasFavoritas(new Set(categorias))
      })
      .catch(() => { })
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <main className={styles.page}>
      {!notFound && (
        <LinkButton to={PATHS.PRODUCTS} appearance="subtle" icon={<ArrowLeft20Regular />} className={styles.back}>
          Volver a los productos
        </LinkButton>
      )}

      {notFound && (
        <EmptyState
          icon={<BoxSearch24Regular />}
          title="No se ha encontrado el producto"
          description="Puede que ya no esté disponible o que la dirección no sea correcta."
        >
          <LinkButton to={PATHS.PRODUCTS} appearance="primary" icon={<ArrowLeft20Regular />}>
            Volver a los productos
          </LinkButton>
        </EmptyState>
      )}

      {failed && !notFound && (
        <MessageBar intent="error">
          <MessageBarBody>No se ha podido cargar el producto. Inténtalo de nuevo.</MessageBarBody>
          <MessageBarActions>
            <Button onClick={retry}>Reintentar</Button>
          </MessageBarActions>
        </MessageBar>
      )}

      {!product && !failed && <DetailSkeleton styles={styles} />}

      {product && (
        <ProductDetail
          key={product.id}
          product={product}
          categoryName={category?.nombre}
          categoryAction={
            category && (
              <FavoriteCategoryButton
                category={category}
                favorite={categoriasFavoritas.has(category.id)}
                onAdd={(categoryId) => guardarCategoria(addFavoriteCategory(categoryId))}
                onRemove={(categoryId) => guardarCategoria(removeFavoriteCategory(categoryId))}
              />
            )
          }
          reviews={reviews}
          reviewsFailed={reviewsFailed}
          onRetryReviews={retryReviews}
          reviewStatus={reviewStatus}
          reviewStatusFailed={reviewStatusFailed}
          onRetryReviewStatus={retryReviewStatus}
          onReviewCreated={() => {
            retryReviews()
            retryReviewStatus()
          }}
          favorite={favoritos.has(product.id)}
          onAddFavorite={anadirFavorito}
          onRemoveFavorite={quitarFavorito}
          inList={enAlgunaLista.has(product.id)}
          onSaveToList={() => setSelectorAbierto(true)}
        />
      )}
      {selectorAbierto && product && (
        <WishlistPickerDialog
          product={product}
          wishlists={listas}
          failed={listasFallidas}
          onRetry={recargarListas}
          onClose={() => setSelectorAbierto(false)}
          onWishlistsChange={cambiarListas}
        />
      )}
    </main>
  )
}
