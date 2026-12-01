
import PropTypes from 'prop-types'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button, Text, makeStyles, mergeClasses, tokens } from '@fluentui/react-components'
import { Bookmark20Filled, Bookmark20Regular, Heart20Filled, Heart20Regular } from '@fluentui/react-icons'
import { getProductDetailPath } from '../../routes/paths'
import { catalogProductPropType } from '../../utils/propTypes'
import { formatRating, resolveImageUrl } from '../../utils/format'
import CartControls from '../cart/CartControls'
import PriceBlock from './PriceBlock'
import RatingStars from './RatingStars'

const SIN_CATEGORIA = '—'

// En el móvil, los botones redondos de favoritos y listas miden 44 px, lo mínimo para el dedo
const MOVIL = '@media (max-width: 767px)'
const TACTIL = { width: '44px', height: '44px', minWidth: '44px', maxWidth: '44px' }

const useStyles = makeStyles({
  card: {
    position: 'relative',
    display: 'flex',
    flexDirection: 'column',
    width: '100%',
    height: '100%',
    overflow: 'hidden',
    backgroundColor: '#fff0df',
    border: '1px solid #e6bd91',
    borderRadius: tokens.borderRadiusXLarge,
    boxShadow: tokens.shadow2,
    transitionProperty: 'box-shadow, transform, border-color',
    transitionDuration: tokens.durationNormal,
    transitionTimingFunction: tokens.curveEasyEase,
    ':hover': {
      transform: 'translateY(-3px)',
      boxShadow: tokens.shadow16,
      borderColor: tokens.colorNeutralStroke1,
    },
  },
  link: {
    textDecoration: 'none',
    display: 'flex',
    flexDirection: 'column',
    flexGrow: 1,
    font: 'inherit',
    color: 'inherit',
    cursor: 'pointer',
    ':focus-visible': {
      outline: `2px solid ${tokens.colorStrokeFocus2}`,
      outlineOffset: '-2px',
    },
  },
  media: {
    position: 'relative',
    display: 'block',
    aspectRatio: '4 / 3',
    overflow: 'hidden',
    backgroundColor: '#fff8f0',
    '@media (max-width: 420px)': {
      aspectRatio: '1 / 1',
    },
  },
  offerCard: {
    backgroundColor: '#ffe1bd',
    border: '1px solid #d98b45',
    boxShadow: '0 3px 10px rgba(166, 86, 24, 0.13)',
  },
  offerMedia: {
    backgroundColor: '#fff1df',
  },
  discountBadge: {
    position: 'absolute',
    top: tokens.spacingVerticalM,
    left: tokens.spacingHorizontalM,
    zIndex: 1,
    padding: `${tokens.spacingVerticalXS} ${tokens.spacingHorizontalS}`,
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: '#b42332',
    color: '#ffffff',
    fontSize: tokens.fontSizeBase200,
    fontWeight: tokens.fontWeightBold,
    lineHeight: tokens.lineHeightBase200,
    boxShadow: tokens.shadow4,
  },
  rankingBadge: {
    position: 'absolute',
    top: tokens.spacingVerticalM,
    left: tokens.spacingHorizontalM,
    zIndex: 1,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: '36px',
    height: '32px',
    padding: `0 ${tokens.spacingHorizontalS}`,
    borderRadius: tokens.borderRadiusCircular,
    backgroundColor: '#8f3d0c',
    color: '#ffffff',
    fontSize: tokens.fontSizeBase300,
    fontWeight: tokens.fontWeightBold,
    boxShadow: tokens.shadow4,
  },
  rankingBadgeFirst: {
    backgroundColor: '#9A6700',
  },
  image: {
    display: 'block',
    width: '100%',
    height: '100%',
    objectFit: 'cover',
    transitionProperty: 'transform',
    transitionDuration: tokens.durationUltraSlow,
    transitionTimingFunction: tokens.curveEasyEase,
  },
  placeholder: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    height: '100%',
    color: tokens.colorNeutralForeground4,
  },
  body: {
    display: 'flex',
    flexDirection: 'column',
    flexGrow: 1,
    gap: tokens.spacingVerticalXS,
    padding: `${tokens.spacingVerticalM} ${tokens.spacingHorizontalM} ${tokens.spacingVerticalXS}`,
    '@media (min-width: 600px)': {
      padding: `${tokens.spacingVerticalL} ${tokens.spacingHorizontalL} ${tokens.spacingVerticalS}`,
    },
    '@media (max-width: 420px)': {
      gap: tokens.spacingVerticalXXS,
      padding: `${tokens.spacingVerticalS} ${tokens.spacingHorizontalS} ${tokens.spacingVerticalXXS}`,
    },
  },
  category: {
    color: tokens.colorBrandForeground1,
    textTransform: 'uppercase',
    letterSpacing: '0.04em',
    fontWeight: tokens.fontWeightSemibold,
    '@media (max-width: 420px)': {
      fontSize: tokens.fontSizeBase100,
      lineHeight: tokens.lineHeightBase100,
    },
  },
  name: {
    display: '-webkit-box',
    WebkitLineClamp: 2,
    WebkitBoxOrient: 'vertical',
    overflow: 'hidden',
    overflowWrap: 'anywhere',
    lineHeight: tokens.lineHeightBase300,
    minHeight: `calc(2 * ${tokens.lineHeightBase300})`,
    '@media (max-width: 420px)': {
      fontSize: tokens.fontSizeBase300,
      lineHeight: tokens.lineHeightBase300,
    },
  },
  rating: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: tokens.spacingHorizontalXS,
    marginTop: 'auto',
    paddingTop: tokens.spacingVerticalXS,
    '@media (max-width: 420px)': {
      fontSize: tokens.fontSizeBase200,
      gap: tokens.spacingHorizontalXXS,
    },
  },
  highlightedRating: {
    alignSelf: 'flex-start',
    padding: `${tokens.spacingVerticalXXS} ${tokens.spacingHorizontalS}`,
    borderRadius: tokens.borderRadiusCircular,
    backgroundColor: '#FFF3CD',
  },
  footer: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalS,
    padding: `${tokens.spacingVerticalXS} ${tokens.spacingHorizontalM} ${tokens.spacingVerticalM}`,
    '@media (min-width: 600px)': {
      padding: `${tokens.spacingVerticalXS} ${tokens.spacingHorizontalL} ${tokens.spacingVerticalL}`,
    },
    '@media (max-width: 420px)': {
      gap: tokens.spacingVerticalXS,
      padding: `${tokens.spacingVerticalXXS} ${tokens.spacingHorizontalS} ${tokens.spacingVerticalS}`,
    },
  },
  muted: {
    color: tokens.colorNeutralForeground3,
  },
  error: {
    color: tokens.colorPaletteRedForeground1,
  },
  favorite: {
    position: 'absolute',
    top: tokens.spacingVerticalS,
    right: tokens.spacingHorizontalS,
    backgroundColor: tokens.colorNeutralBackground1,
    boxShadow: tokens.shadow4,
    [MOVIL]: TACTIL,
  },
  saveToList: {
    position: 'absolute',
    top: `calc(${tokens.spacingVerticalS} + 40px)`,
    right: tokens.spacingHorizontalS,
    backgroundColor: tokens.colorNeutralBackground1,
    boxShadow: tokens.shadow4,
    // En el móvil, más abajo para que no se monte sobre el corazón, que es más grande
    [MOVIL]: { ...TACTIL, top: `calc(${tokens.spacingVerticalS} + 52px)` },
  },
  listIcon: {
    color: tokens.colorBrandForeground1,
  },
  favoriteIcon: {
    color: tokens.colorPaletteRedForeground1,
  },
  srOnly: {
    position: 'absolute',
    width: '1px',
    height: '1px',
    padding: 0,
    margin: '-1px',
    overflow: 'hidden',
    clip: 'rect(0, 0, 0, 0)',
    whiteSpace: 'nowrap',
    border: 0,
  },
  placeholderImage: {
    width: '24px',
    height: '24px',
    objectFit: 'contain',
  },
})

const IMAGEN_SIN_DISPONER =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M3 3l18 18M10 12l-4 6h12l-3-4-2 2M6 6h11a2 2 0 0 1 2 2v8' fill='none' stroke='%23999999' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E"

// Imagen del producto y sus distintivos visuales.
function ProductMedia({ product, offerStyle, rankBadge }) {
  const styles = useStyles()
  const [imageFailed, setImageFailed] = useState(false)
  const imageRef = useRef(null)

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

  const hasImage = Boolean(product.imagen) && !imageFailed

  return (
    <span className={mergeClasses(styles.media, offerStyle && styles.offerMedia)}>
      {hasImage ? (
        <img
          ref={imageRef}
          className={styles.image}
          src={resolveImageUrl(product.imagen)}
          alt={product.nombre}
          loading="lazy"
        />
      ) : (
        <span className={styles.placeholder}>
          <img
            className={styles.placeholderImage}
            src={IMAGEN_SIN_DISPONER}
            alt="Sin imagen"
          />
        </span>
      )}

      {rankBadge ? (
        <span
          className={mergeClasses(
            styles.rankingBadge,
            rankBadge === 1 && styles.rankingBadgeFirst,
          )}
        >
          #{rankBadge}
        </span>
      ) : (
        product.descuento && (
          <span className={styles.discountBadge}>
            {`OFERTA · -${product.descuento.porcentaje}%`}
          </span>
        )
      )}
    </span>
  )
}

ProductMedia.propTypes = {
  product: catalogProductPropType.isRequired,
  offerStyle: PropTypes.bool.isRequired,
  rankBadge: PropTypes.number,
}

// Valoración y número de opiniones del producto.
function ProductRating({ product, highlightRating }) {
  const styles = useStyles()
  const rated = product.valoracion !== null && product.numValoraciones > 0

  return (
    <span
      className={mergeClasses(
        styles.rating,
        highlightRating && styles.highlightedRating,
      )}
    >
      {rated ? (
        <>
          <span>
            <img
              className={styles.srOnly}
              src="data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs="
              alt={`Valoración: ${formatRating(product.valoracion)} de 5`}
              aria-label={`Valoración: ${formatRating(product.valoracion)} de 5`}
            />
            <span aria-hidden="true">
              <RatingStars value={product.valoracion} />
            </span>
          </span>

          <Text weight="semibold">
            {formatRating(product.valoracion)}
          </Text>

          <Text className={styles.muted}>
            ({product.numValoraciones})
          </Text>
        </>
      ) : (
        <Text className={styles.muted}>Sin valoraciones</Text>
      )}
    </span>
  )
}

ProductRating.propTypes = {
  product: catalogProductPropType.isRequired,
  highlightRating: PropTypes.bool.isRequired,
}

// Acción para añadir o quitar un producto de favoritos.
function FavoriteButton({ product, favorite, disabled, onClick }) {
  const styles = useStyles()

  const label = favorite
    ? `Quitar ${product.nombre} de favoritos`
    : `Añadir ${product.nombre} a favoritos`

  return (
    <Button
      as="button"
      shape="circular"
      className={styles.favorite}
      icon={
        favorite
          ? <Heart20Filled className={styles.favoriteIcon} />
          : <Heart20Regular />
      }
      aria-label={label}
      title={favorite ? 'Quitar de favoritos' : 'Añadir a favoritos'}
      disabled={disabled}
      onClick={onClick}
    />
  )
}

FavoriteButton.propTypes = {
  product: catalogProductPropType.isRequired,
  favorite: PropTypes.bool.isRequired,
  disabled: PropTypes.bool.isRequired,
  onClick: PropTypes.func.isRequired,
}

// Acción para guardar un producto en una lista de deseos.
function SaveToListButton({ product, inList, onSaveToList }) {
  const styles = useStyles()

  return (
    <Button
      as="button"
      shape="circular"
      className={styles.saveToList}
      icon={
        inList
          ? <Bookmark20Filled className={styles.listIcon} />
          : <Bookmark20Regular />
      }
      aria-label={
        inList
          ? `Cambiar las listas de ${product.nombre}`
          : `Guardar ${product.nombre} en una lista`
      }
      title={inList ? 'Guardado en una lista' : 'Guardar en una lista'}
      onClick={() => onSaveToList(product)}
    />
  )
}

SaveToListButton.propTypes = {
  product: catalogProductPropType.isRequired,
  inList: PropTypes.bool.isRequired,
  onSaveToList: PropTypes.func.isRequired,
}

// Mensaje de error específico para cada operación de favoritos.
function favoriteFailure(favorite, failure) {
  if (favorite) {
    return 'No se ha podido quitar de favoritos. Inténtalo de nuevo.'
  }

  return failure?.code === 'PRODUCT_NOT_FOUND'
    ? 'Este producto ya no está disponible.'
    : 'No se ha podido añadir a favoritos. Inténtalo de nuevo.'
}

// Tarjeta de producto del catálogo.
export default function ProductCard({
  product,
  categoryName,
  favorite = false,
  onAddFavorite,
  onRemoveFavorite,
  inList = false,
  onSaveToList,
  offerStyle = false,
  rankBadge,
  highlightRating = false,
}) {
  const styles = useStyles()

  const [savingFavorite, setSavingFavorite] = useState(false)
  const [favoriteError, setFavoriteError] = useState('')

  const toggleFavorite = async () => {
    setFavoriteError('')
    setSavingFavorite(true)

    try {
      if (favorite) {
        await onRemoveFavorite(product.id)
      } else {
        await onAddFavorite(product.id)
      }
    } catch (failure) {
      setFavoriteError(favoriteFailure(favorite, failure))
    } finally {
      setSavingFavorite(false)
    }
  }

  const showFavoriteButton = onAddFavorite && product.disponible
  const showSaveButton = onSaveToList && product.disponible

  return (
    <div className={mergeClasses(styles.card, offerStyle && styles.offerCard)}>
      <Link to={getProductDetailPath(product.id)} className={styles.link}>
        <ProductMedia
          product={product}
          offerStyle={offerStyle}
          rankBadge={rankBadge}
        />

        <span className={styles.body}>
          <Text size={200} className={styles.category}>
            {categoryName ?? SIN_CATEGORIA}
          </Text>

          <Text weight="semibold" size={400} className={styles.name}>
            {product.nombre}
          </Text>

          <ProductRating
            product={product}
            highlightRating={highlightRating}
          />
        </span>
      </Link>

      {showFavoriteButton && (
        <FavoriteButton
          product={product}
          favorite={favorite}
          disabled={savingFavorite || (favorite && !onRemoveFavorite)}
          onClick={toggleFavorite}
        />
      )}

      {showSaveButton && (
        <SaveToListButton
          product={product}
          inList={inList}
          onSaveToList={onSaveToList}
        />
      )}

      <div className={styles.footer}>
        <PriceBlock
          compact
          precio={product.precio}
          descuento={product.descuento}
          precioFinal={product.precioFinal}
        />

        <CartControls product={product} />

        {favoriteError && (
          <Text role="alert" size={200} className={styles.error}>
            {favoriteError}
          </Text>
        )}
      </div>
    </div>
  )
}

ProductCard.propTypes = {
  product: catalogProductPropType.isRequired,
  categoryName: PropTypes.string,
  favorite: PropTypes.bool,
  onAddFavorite: PropTypes.func,
  onRemoveFavorite: PropTypes.func,
  inList: PropTypes.bool,
  onSaveToList: PropTypes.func,
  offerStyle: PropTypes.bool,
  rankBadge: PropTypes.number,
  highlightRating: PropTypes.bool,
}
