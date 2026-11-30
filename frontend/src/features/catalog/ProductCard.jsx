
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
  },
  category: {
    color: tokens.colorBrandForeground1,
    textTransform: 'uppercase',
    letterSpacing: '0.04em',
    fontWeight: tokens.fontWeightSemibold,
  },
  name: {
    display: '-webkit-box',
    WebkitLineClamp: 2,
    WebkitBoxOrient: 'vertical',
    overflow: 'hidden',
    overflowWrap: 'anywhere',
    lineHeight: tokens.lineHeightBase300,
    minHeight: `calc(2 * ${tokens.lineHeightBase300})`,
  },
  rating: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: tokens.spacingHorizontalXS,
    marginTop: 'auto',
    paddingTop: tokens.spacingVerticalXS,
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
  },
  // Debajo del corazón, con el mismo aspecto
  saveToList: {
    position: 'absolute',
    top: `calc(${tokens.spacingVerticalS} + 40px)`,
    right: tokens.spacingHorizontalS,
    backgroundColor: tokens.colorNeutralBackground1,
    boxShadow: tokens.shadow4,
  },
  // El marcador relleno es la señal de que está en alguna lista de deseos.
  listIcon: {
    color: tokens.colorBrandForeground1,
  },
  // El corazón relleno en rojo es la señal de que ya está en favoritos, también mientras se quita.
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

// Tarjeta de producto del catálogo. Permite acceder al detalle, añadir al carrito
// y gestionar favoritos. Las tarjetas de ofertas utilizan un estilo diferenciado. Con `onSaveToList` tiene otro
// botón para guardarlo en sus listas de deseos (PBI 534), relleno si está en alguna (`inList`); también permite ir
// directamente a la sección de valoraciones.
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

  const [imageFailed, setImageFailed] = useState(false)
  const [savingFavorite, setSavingFavorite] = useState(false)
  const [favoriteError, setFavoriteError] = useState('')

  const imageRef = useRef(null)
  const hasImage = Boolean(product.imagen) && !imageFailed
  const rated = product.valoracion !== null && product.numValoraciones > 0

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
      await (favorite
        ? onRemoveFavorite(product.id)
        : onAddFavorite(product.id))
    } catch (failure) {
      setFavoriteError(favoriteFailure(failure))
    } finally {
      setSavingFavorite(false)
    }
  }

  return (
    <div className={mergeClasses(styles.card, offerStyle && styles.offerCard)}>
      <Link to={getProductDetailPath(product.id)} className={styles.link}>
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
                src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M3 3l18 18M10 12l-4 6h12l-3-4-2 2M6 6h11a2 2 0 0 1 2 2v8' fill='none' stroke='%23999999' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E"
                alt="Sin imagen"
              />
            </span>
          )}

          {rankBadge ? (
            <span className={mergeClasses(styles.rankingBadge, rankBadge === 1 && styles.rankingBadgeFirst)}>
              #{rankBadge}
            </span>
          ) : product.descuento && (
            <span className={styles.discountBadge}>
              {`OFERTA · -${product.descuento.porcentaje}%`}
            </span>
          )}
        </span>

        <span className={styles.body}>
          <Text size={200} className={styles.category}>
            {categoryName ?? SIN_CATEGORIA}
          </Text>

          <Text weight="semibold" size={400} className={styles.name}>
            {product.nombre}
          </Text>

          <span className={mergeClasses(styles.rating, highlightRating && styles.highlightedRating)}>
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
        </span>
      </Link>

      {onAddFavorite && product.disponible && (
        <Button
          as="button"
          shape="circular"
          className={styles.favorite}
          icon={
            favorite
              ? <Heart20Filled className={styles.favoriteIcon} />
              : <Heart20Regular />
          }
          aria-label={
            favorite
              ? `Quitar ${product.nombre} de favoritos`
              : `Añadir ${product.nombre} a favoritos`
          }
          title={favorite ? 'Quitar de favoritos' : 'Añadir a favoritos'}
          disabled={savingFavorite || (favorite && !onRemoveFavorite)}
          onClick={toggleFavorite}
        />
      )}

      {onSaveToList && product.disponible && (
        <Button
          as="button"
          shape="circular"
          className={styles.saveToList}
          icon={inList ? <Bookmark20Filled className={styles.listIcon} /> : <Bookmark20Regular />}
          aria-label={inList ? `Cambiar las listas de ${product.nombre}` : `Guardar ${product.nombre} en una lista`}
          title={inList ? 'Guardado en una lista' : 'Guardar en una lista'}
          onClick={() => onSaveToList(product)}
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
