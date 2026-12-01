
import PropTypes from 'prop-types'
import { useEffect, useRef, useState } from 'react'
import { Button, Text, Title1, makeStyles, mergeClasses, tokens } from '@fluentui/react-components'
import {
  Bookmark20Filled,
  Bookmark20Regular,
  BuildingShop20Regular,
  Heart20Filled,
  Heart20Regular,
} from '@fluentui/react-icons'
import { formatRating, resolveImageUrl } from '../../utils/format'
import AddToCartButton from '../cart/AddToCartButton'
import QuantityStepper from '../cart/QuantityStepper'
import { productDetailPropType, reviewPropType, reviewStatusPropType } from '../../utils/propTypes'
import ReviewForm from '../reviews/ReviewForm'
import ReviewList from '../reviews/ReviewList'
import { reviewSummary } from '../reviews/reviewSummary'
import PriceBlock from './PriceBlock'
import RatingStars from './RatingStars'
import { stockStatus } from './stockStatus'

const SIN_CATEGORIA = '—'
const SIN_DESCRIPCION = 'Este producto no tiene descripción.'

const aparece = {
  animationName: {
    from: { opacity: 0, transform: 'translateY(14px)' },
    to: { opacity: 1, transform: 'translateY(0)' },
  },
  animationDuration: tokens.durationSlow,
  animationTimingFunction: tokens.curveDecelerateMid,
  animationFillMode: 'both',
  '@media (prefers-reduced-motion: reduce)': {
    animationName: 'none',
  },
}

const useStyles = makeStyles({
  page: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXXXL,
  },
  // Dos columnas iguales en las dos filas (foto y compra; descripción e información), para que los bordes coincidan
  columns: {
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1fr)',
    gap: tokens.spacingVerticalXXL,
    '@media (min-width: 860px)': {
      gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)',
      gap: tokens.spacingHorizontalXXL,
    },
  },
  // En pantallas anchas la imagen tiene la misma altura que el bloque de compra.
  media: {
    ...aparece,
    position: 'relative',
    aspectRatio: '4 / 3',
    overflow: 'hidden',
    backgroundColor: tokens.colorNeutralBackground3,
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    borderRadius: tokens.borderRadiusXXLarge,
    boxShadow: tokens.shadow16,
    '@media (min-width: 860px)': {
      aspectRatio: 'auto',
      minHeight: '400px',
    },
  },
  image: {
    position: 'absolute',
    inset: 0,
    display: 'block',
    width: '100%',
    height: '100%',
    objectFit: 'cover',
    transitionProperty: 'transform',
    transitionDuration: tokens.durationUltraSlow,
    transitionTimingFunction: tokens.curveEasyEase,
    ':hover': {
      transform: 'scale(1.05)',
    },
  },
  placeholder: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    height: '100%',
    color: tokens.colorNeutralForeground4,
  },
  placeholderImage: {
    width: '24px',
    height: '24px',
    objectFit: 'contain',
  },
  info: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalL,
    minWidth: 0,
  },
  header: {
    ...aparece,
    animationDelay: '80ms',
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalS,
  },
  categoryRow: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: tokens.spacingHorizontalS,
  },
  category: {
    color: tokens.colorBrandForeground1,
    textTransform: 'uppercase',
    letterSpacing: '0.06em',
    fontWeight: tokens.fontWeightSemibold,
  },
  title: {
    margin: 0,
    overflowWrap: 'anywhere',
  },
  vendor: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalS,
    color: tokens.colorNeutralForeground2,
  },
  rating: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: tokens.spacingHorizontalS,
  },
  muted: {
    color: tokens.colorNeutralForeground3,
  },
  ownReviewLink: {
    color: tokens.colorPaletteMarigoldForeground2,
    fontWeight: tokens.fontWeightSemibold,
    textDecorationLine: 'underline',
    textUnderlineOffset: '2px',
    ':hover': {
      color: tokens.colorPaletteMarigoldForeground1,
    },
    ':focus-visible': {
      outline: `2px solid ${tokens.colorPaletteMarigoldForeground2}`,
      outlineOffset: '2px',
      borderRadius: tokens.borderRadiusSmall,
    },
  },
  panel: {
    ...aparece,
    animationDelay: '160ms',
    flexGrow: 1,
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    gap: tokens.spacingVerticalL,
    padding: tokens.spacingHorizontalXL,
    backgroundColor: tokens.colorNeutralBackground1,
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    borderRadius: tokens.borderRadiusXLarge,
    boxShadow: tokens.shadow4,
  },
  // La cantidad y el botón del carrito, a la misma altura; el botón ocupa lo que queda
  buy: {
    display: 'grid',
    gridTemplateColumns: 'auto minmax(0, 1fr)',
    alignItems: 'start',
    gap: tokens.spacingHorizontalM,
    '& > :first-child': { minHeight: '32px', boxSizing: 'border-box' },
  },
  // El corazón relleno en rojo es la señal de que el producto ya está en favoritos.
  favoriteIcon: {
    color: tokens.colorPaletteRedForeground1,
  },
  // El marcador relleno es la señal de que está en alguna lista de deseos.
  listIcon: {
    color: tokens.colorBrandForeground1,
  },
  // Los dos botones, del mismo ancho; si no caben, uno debajo del otro
  saveActions: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 190px), 1fr))',
    gap: tokens.spacingHorizontalM,
  },
  favoriteError: {
    color: tokens.colorPaletteRedForeground1,
  },
  stock: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalS,
    fontWeight: tokens.fontWeightSemibold,
  },
  dot: {
    width: '10px',
    height: '10px',
    borderRadius: tokens.borderRadiusCircular,
  },
  success: {
    backgroundColor: tokens.colorPaletteGreenBackground3,
  },
  warning: {
    backgroundColor: tokens.colorPaletteMarigoldBackground3,
  },
  danger: {
    backgroundColor: tokens.colorPaletteRedBackground3,
  },
  subtle: {
    backgroundColor: tokens.colorNeutralForeground4,
  },
  section: {
    ...aparece,
    animationDelay: '240ms',
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalS,
  },
  card: {
    gap: tokens.spacingVerticalM,
    padding: tokens.spacingHorizontalXL,
    backgroundColor: tokens.colorNeutralBackground1,
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    borderRadius: tokens.borderRadiusXLarge,
    boxShadow: tokens.shadow4,
  },
  // Las valoraciones ocupan el ancho completo: a la izquierda la nota y el formulario, a la derecha las opiniones
  reviews: {
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1fr)',
    gap: tokens.spacingVerticalL,
    alignItems: 'start',
    '@media (min-width: 860px)': {
      gridTemplateColumns: 'minmax(280px, 360px) minmax(0, 1fr)',
      gap: tokens.spacingHorizontalXXL,
    },
  },
  reviewsAside: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalL,
  },
  sectionTitle: {
    margin: 0,
    fontSize: tokens.fontSizeBase400,
    fontWeight: tokens.fontWeightSemibold,
  },
  description: {
    whiteSpace: 'pre-line',
    overflowWrap: 'anywhere',
    lineHeight: tokens.lineHeightBase400,
    color: tokens.colorNeutralForeground2,
  },
  facts: {
    display: 'grid',
    gridTemplateColumns: 'auto minmax(0, 1fr)',
    columnGap: tokens.spacingHorizontalXL,
    rowGap: tokens.spacingVerticalS,
    margin: 0,
  },
  term: {
    color: tokens.colorNeutralForeground3,
  },
  detail: {
    margin: 0,
    fontWeight: tokens.fontWeightSemibold,
    overflowWrap: 'anywhere',
  },
  summary: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalXL,
  },
  average: {
    fontSize: tokens.fontSizeHero900,
    lineHeight: tokens.lineHeightHero900,
    fontWeight: tokens.fontWeightBold,
  },
  summaryRating: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXXS,
  },
})

const valoraciones = (n) => `${n} ${n === 1 ? 'valoración' : 'valoraciones'}`

// Determina qué contenido debe mostrarse según el estado de la valoración del cliente.
function renderReviewAccess({
  reviewStatusFailed,
  reviewStatus,
  productId,
  onRetryReviewStatus,
  onReviewCreated,
  styles,
}) {
  if (reviewStatusFailed) {
    return (
      <div>
        <Text role="alert">
          No se ha podido comprobar si puedes valorar este producto.
        </Text>
        <Button appearance="secondary" onClick={onRetryReviewStatus}>
          Reintentar
        </Button>
      </div>
    )
  }

  if (!reviewStatus) {
    return (
      <Text className={styles.muted}>
        Comprobando si puedes valorar este producto…
      </Text>
    )
  }

  if (reviewStatus.haValorado && !reviewStatus.miValoracionId) {
    return (
      <Text className={styles.muted}>
        Ya has valorado este producto.
      </Text>
    )
  }

  if (reviewStatus.haComprado && !reviewStatus.haValorado) {
    return (
      <ReviewForm
        productId={productId}
        onCreated={onReviewCreated}
      />
    )
  }

  return (
    <Text className={styles.muted}>
      Solo puedes valorar productos de pedidos entregados.
    </Text>
  )
}

// Detalle de un producto para el cliente (HU8): imagen, nombre, proveedor, valoración, precio, disponibilidad,
// descripción, una ficha con los datos del producto y las valoraciones de los clientes (HU13). Solo presenta: la
// página es la que pide el producto y sus valoraciones. Con `onAddFavorite` ofrece además añadirlo a favoritos y, si
// ya lo está (`favorite`), quitarlo con `onRemoveFavorite` (HU14); si no se puede, lo avisa. `categoryAction` sustituye al
// nombre de la categoría: la pastilla para añadirla a las favoritas (AB#528). Con `onSaveToList` ofrece además guardarlo en sus
// listas de deseos (PBI 534); `inList` dice si ya está en alguna.
export default function ProductDetail({
  product,
  categoryName,
  categoryAction = null,
  reviews = null,
  reviewsFailed = false,
  onRetryReviews,
  reviewStatus = null,
  reviewStatusFailed = false,
  onRetryReviewStatus,
  onReviewCreated,
  favorite = false,
  onAddFavorite,
  onRemoveFavorite,
  inList = false,
  onSaveToList,
}) {
  const styles = useStyles()

  // Si la imagen no carga (dirección rota), se enseña el mismo marcador que cuando no hay imagen.
  const [imageFailed, setImageFailed] = useState(false)
  const imageRef = useRef(null)
  const hasImage = Boolean(product.imagen) && !imageFailed
  const { valoracion, numValoraciones } = reviewSummary(product, reviews)
  const rated = valoracion !== null && numValoraciones > 0
  const status = stockStatus(product)
  const [quantity, setQuantity] = useState(1)
  const canBuy = status.key === 'in' || status.key === 'low'
  const category = categoryName ?? SIN_CATEGORIA
  const [savingFavorite, setSavingFavorite] = useState(false)
  const [favoriteError, setFavoriteError] = useState('')
  const [reviewsPage, setReviewsPage] = useState(1)

  useEffect(() => {
    if (!reviews) return
    const totalPages = Math.max(1, Math.ceil(reviews.length / 5))
    setReviewsPage((current) => Math.min(current, totalPages))
  }, [reviews])

  useEffect(() => {
    const image = imageRef.current
    if (!image) return undefined

    const handleError = () => setImageFailed(true)
    image.addEventListener('error', handleError)

    if (image.complete && image.naturalWidth === 0) {
      handleError()
    }

    return () => image.removeEventListener('error', handleError)
  }, [])

  const favoriteFailure = (failure) => {
    if (favorite) {
      return 'No se ha podido quitar de favoritos. Inténtalo de nuevo.'
    }

    return failure?.code === 'PRODUCT_NOT_FOUND'
      ? 'Este producto ya no está disponible.'
      : 'No se ha podido añadir a favoritos. Inténtalo de nuevo.'
  }

  const toggleFavorite = async () => {
    setFavoriteError('')
    setSavingFavorite(true)

    try {
      await (favorite ? onRemoveFavorite(product.id) : onAddFavorite(product.id))
    } catch (failure) {
      setFavoriteError(favoriteFailure(failure))
    } finally {
      setSavingFavorite(false)
    }
  }

  return (
    <div className={styles.page}>
      <div className={styles.columns}>
        <div className={styles.media}>
          {hasImage ? (
            <img
              ref={imageRef}
              className={styles.image}
              src={resolveImageUrl(product.imagen)}
              alt={product.nombre}
            />
          ) : (
            <span className={styles.placeholder}>
              <img
                className={styles.placeholderImage}
                src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M3 3l18 18M10 12l-4 6h12l-3-4-2 2M6 6h11a2 2 0 0 1 2 2v8' fill='none' stroke='%23999999' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E"
                alt="Sin imagen"
              />
            </span>
          )}
        </div>

        <div className={styles.info}>
          <div className={styles.header}>
            <div className={styles.categoryRow}>
              {categoryAction ?? (
                <Text size={200} className={styles.category}>
                  {category}
                </Text>
              )}
            </div>

            <Title1 as="h1" className={styles.title}>
              {product.nombre}
            </Title1>

            <Text className={styles.vendor}>
              <BuildingShop20Regular />
              <span>
                Vendido por <strong>{product.vendedor.nombreComercial}</strong>
              </span>
            </Text>

            <div className={styles.rating}>
              {rated ? (
                <>
                  <RatingStars value={valoracion} size={22} />
                  <Text weight="semibold">{formatRating(valoracion)}</Text>
                  <Text className={styles.muted}>
                    {valoraciones(numValoraciones)}
                  </Text>
                </>
              ) : (
                <Text className={styles.muted}>Sin valoraciones</Text>
              )}

              {reviewStatus?.haValorado && reviewStatus.miValoracionId && (
                <a
                  className={styles.ownReviewLink}
                  href="#valoraciones-producto"
                  onClick={() => {
                    const ownReviewIndex = reviews?.findIndex(
                      ({ id }) => id === reviewStatus.miValoracionId,
                    ) ?? -1
                    if (ownReviewIndex >= 0) {
                      setReviewsPage(Math.floor(ownReviewIndex / 5) + 1)
                    }
                  }}
                >
                  Ya has valorado este producto · Ver mi valoración
                </a>
              )}
            </div>
          </div>

          <div className={styles.panel}>
            <PriceBlock
              precio={product.precio}
              descuento={product.descuento}
              precioFinal={product.precioFinal}
            />

            <span className={styles.stock}>
              <span
                className={mergeClasses(styles.dot, styles[status.tone])}
                aria-hidden="true"
              />
              {status.label}
            </span>

            {canBuy ? (
              <div className={styles.buy}>
                <QuantityStepper
                  value={quantity}
                  max={product.stock}
                  onChange={setQuantity}
                />
                <AddToCartButton product={product} quantity={quantity} fullWidth />
              </div>
            ) : (
              <AddToCartButton product={product} fullWidth />
            )}

            <div className={styles.saveActions}>
              {onAddFavorite && (
                <Button
                  as="button"
                  appearance="secondary"
                  icon={favorite ? <Heart20Filled className={styles.favoriteIcon} /> : <Heart20Regular />}
                  disabled={savingFavorite}
                  onClick={toggleFavorite}
                >
                  {favorite ? 'Quitar de favoritos' : 'Añadir a favoritos'}
                </Button>
              )}

              {onSaveToList && (
                <Button
                  as="button"
                  appearance="secondary"
                  icon={inList ? <Bookmark20Filled className={styles.listIcon} /> : <Bookmark20Regular />}
                  onClick={onSaveToList}
                >
                  {inList ? 'Guardado en una lista' : 'Guardar en una lista'}
                </Button>
              )}
            </div>

            {favoriteError && (
              <Text role="alert" size={200} className={styles.favoriteError}>
                {favoriteError}
              </Text>
            )}
          </div>
        </div>
      </div>

      <div className={styles.columns}>
        <section
          className={mergeClasses(styles.section, styles.card)}
          aria-labelledby="descripcion-producto"
        >
          <h2 id="descripcion-producto" className={styles.sectionTitle}>
            Descripción
          </h2>
          <Text className={styles.description}>
            {product.descripcion || SIN_DESCRIPCION}
          </Text>
        </section>

        <section
          className={mergeClasses(styles.section, styles.card)}
          aria-labelledby="informacion-producto"
        >
          <h2 id="informacion-producto" className={styles.sectionTitle}>
            Información del producto
          </h2>

          <dl className={styles.facts}>
            <dt className={styles.term}>Categoría</dt>
            <dd className={styles.detail}>{category}</dd>

            <dt className={styles.term}>Proveedor</dt>
            <dd className={styles.detail}>
              {product.vendedor.nombreComercial}
            </dd>

            <dt className={styles.term}>Disponibilidad</dt>
            <dd className={styles.detail}>{status.label}</dd>

            <dt className={styles.term}>Referencia</dt>
            <dd className={styles.detail}>{product.id}</dd>
          </dl>
        </section>
      </div>

      <section
        className={styles.section}
        aria-labelledby="valoraciones-producto"
      >
        <h2 id="valoraciones-producto" className={styles.sectionTitle}>
          Valoraciones de los clientes
        </h2>

        <div className={styles.reviews}>
          <div className={styles.reviewsAside}>
            {rated && (
              <div className={mergeClasses(styles.summary, styles.card)}>
                <span className={styles.average}>
                  {formatRating(valoracion)}
                </span>

                <div className={styles.summaryRating}>
                  <RatingStars value={valoracion} size={24} />
                  <Text className={styles.muted}>
                    Basada en {valoraciones(numValoraciones)}
                  </Text>
                </div>
              </div>
            )}

            {renderReviewAccess({
              reviewStatusFailed,
              reviewStatus,
              productId: product.id,
              onRetryReviewStatus,
              onReviewCreated: () => {
                setReviewsPage(1)
                onReviewCreated()
              },
              styles,
            })}
          </div>

          <ReviewList
            reviews={reviews}
            failed={reviewsFailed}
            onRetry={onRetryReviews}
            myReviewId={
              reviewStatus?.haValorado
                ? reviewStatus.miValoracionId
                : null
            }
            page={reviewsPage}
            onPageChange={setReviewsPage}
          />
        </div>
      </section>
    </div>
  )
}

ProductDetail.propTypes = {
  product: productDetailPropType.isRequired,
  categoryName: PropTypes.string,
  categoryAction: PropTypes.node,
  reviews: PropTypes.arrayOf(reviewPropType),
  reviewsFailed: PropTypes.bool,
  onRetryReviews: PropTypes.func.isRequired,
  reviewStatus: reviewStatusPropType,
  reviewStatusFailed: PropTypes.bool,
  onRetryReviewStatus: PropTypes.func.isRequired,
  onReviewCreated: PropTypes.func.isRequired,
  favorite: PropTypes.bool,
  onAddFavorite: PropTypes.func,
  onRemoveFavorite: PropTypes.func,
  inList: PropTypes.bool,
  onSaveToList: PropTypes.func,
}
