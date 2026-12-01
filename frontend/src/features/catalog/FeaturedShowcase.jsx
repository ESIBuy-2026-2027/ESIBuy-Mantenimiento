
import PropTypes from 'prop-types'
import { Link, useNavigate } from 'react-router-dom'
import { Subtitle1, Text, makeStyles, mergeClasses, tokens } from '@fluentui/react-components'
import { ArrowTrending20Regular, Star16Filled, Trophy20Filled } from '@fluentui/react-icons'
import TiltedGridHero from '../../components/TiltedGridHero'
import { getProductDetailPath } from '../../routes/paths'
import { formatRating, resolveImageUrl } from '../../utils/format'

const featuredProductPropType = PropTypes.shape({
  id: PropTypes.string.isRequired,
  nombre: PropTypes.string.isRequired,
  imagen: PropTypes.string,
  valoracion: PropTypes.number,
  unidades: PropTypes.number,
})

const useStyles = makeStyles({
  section: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalM,
    width: '100%',
  },
  header: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXXS,
    width: '100%',
    maxWidth: '860px',
    boxSizing: 'border-box',
    margin: '0 auto',
    padding: `0 ${tokens.spacingHorizontalL}`,
  },
  rankingSwitcher: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
    gap: tokens.spacingHorizontalXL,
    width: '100%',
    minWidth: 0,
    border: 0,
    margin: 0,
    padding: 0,
    borderBottom: `1px solid ${tokens.colorNeutralStroke2}`,
  },
  visuallyHidden: {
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
  rankingButton: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalS,
    width: '100%',
    minHeight: '48px',
    padding: `${tokens.spacingVerticalS} 0`,
    border: 0,
    borderBottom: '3px solid transparent',
    marginBottom: '-1px',
    backgroundColor: 'transparent',
    color: tokens.colorNeutralForeground3,
    font: 'inherit',
    textAlign: 'left',
    cursor: 'pointer',
    transitionProperty: 'color, border-color',
    transitionDuration: tokens.durationNormal,
    ':hover': { color: tokens.colorNeutralForeground1 },
    ':focus-visible': {
      outline: `2px solid ${tokens.colorStrokeFocus2}`,
      outlineOffset: '3px',
    },
  },
  rankingButtonSelected: {
    color: '#b84207',
    borderBottomColor: '#e95a0c',
    fontWeight: tokens.fontWeightSemibold,
  },
  rankingIcon: {
    flexShrink: 0,
    color: '#e95a0c',
  },
  rankingLabel: {
    textWrap: 'balance',
  },
  trophy: {
    color: tokens.colorPaletteMarigoldForeground2,
  },
  subtitle: {
    color: tokens.colorNeutralForeground3,
    minHeight: '1.4em',
  },
  emptyState: {
    display: 'grid',
    placeItems: 'center',
    minHeight: '160px',
    padding: tokens.spacingHorizontalXL,
    textAlign: 'center',
    color: tokens.colorNeutralForeground2,
  },
  stage: {
    position: 'relative',
  },
  band: {
    height: '260px',
    '@media (min-width: 600px)': {
      height: '320px',
    },
    '@media (min-width: 1100px)': {
      height: '380px',
    },
  },
  list: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    display: 'flex',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: tokens.spacingHorizontalS,
    margin: 0,
    padding: tokens.spacingHorizontalM,
    listStyleType: 'none',
    backgroundColor: tokens.colorNeutralBackground1,
    boxShadow: tokens.shadow16,
    opacity: 0,
    pointerEvents: 'none',
    transitionProperty: 'opacity',
    transitionDuration: tokens.durationFast,
    ':focus-within': {
      opacity: 1,
      pointerEvents: 'auto',
    },
  },
  button: {
    textDecoration: 'none',
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalS,
    padding: `${tokens.spacingVerticalXS} ${tokens.spacingHorizontalM}`,
    font: 'inherit',
    color: 'inherit',
    cursor: 'pointer',
    backgroundColor: tokens.colorNeutralBackground1,
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    borderRadius: tokens.borderRadiusCircular,
    ':focus-visible': {
      outline: `2px solid ${tokens.colorStrokeFocus2}`,
      outlineOffset: '2px',
    },
  },
  rank: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    width: '24px',
    height: '24px',
    borderRadius: tokens.borderRadiusCircular,
    color: tokens.colorNeutralForegroundOnBrand,
    backgroundColor: tokens.colorBrandBackground,
    fontWeight: tokens.fontWeightBold,
    fontSize: tokens.fontSizeBase200,
  },
  rating: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalXXS,
    color: tokens.colorPaletteMarigoldForeground2,
  },
  captionRank: {
    position: 'absolute',
    top: '0.7em',
    left: '0.7em',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: '2em',
    height: '2em',
    borderRadius: '1em',
    backgroundColor: tokens.colorBrandBackground,
    fontWeight: tokens.fontWeightBold,
    fontSize: '0.9em',
    boxShadow: tokens.shadow4,
  },
  captionFirst: {
    backgroundColor: tokens.colorPaletteMarigoldForeground2,
  },
  captionInfo: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    padding: '2.4em 0.8em 0.7em',
    backgroundImage: 'linear-gradient(to top, rgba(0, 0, 0, 0.72), rgba(0, 0, 0, 0))',
  },
  captionName: {
    display: '-webkit-box',
    WebkitLineClamp: 2,
    WebkitBoxOrient: 'vertical',
    overflow: 'hidden',
    overflowWrap: 'anywhere',
    fontWeight: tokens.fontWeightSemibold,
    lineHeight: 1.2,
  },
  captionRating: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.3em',
    marginTop: '0.3em',
    fontSize: '0.9em',
    fontWeight: tokens.fontWeightSemibold,
  },
  captionSales: {
    color: tokens.colorNeutralForegroundOnBrand,
  },
  star: {
    color: tokens.colorPaletteMarigoldForeground3,
  },
})

function RankingSwitcher({ ranking, onRankingChange, styles }) {
  const isValorados = ranking === 'valorados'

  return (
    <fieldset className={styles.rankingSwitcher}>
      <legend className={styles.visuallyHidden}>
        Selecciona un ranking de productos
      </legend>

      <button
        type="button"
        className={mergeClasses(
          styles.rankingButton,
          isValorados && styles.rankingButtonSelected,
        )}
        aria-pressed={isValorados}
        onClick={() => onRankingChange('valorados')}
      >
        <Trophy20Filled
          className={mergeClasses(styles.rankingIcon, styles.trophy)}
          aria-hidden="true"
        />
        <Subtitle1 as="span" className={styles.rankingLabel}>
          Top 10 mejor valorados
        </Subtitle1>
      </button>

      <button
        type="button"
        className={mergeClasses(
          styles.rankingButton,
          !isValorados && styles.rankingButtonSelected,
        )}
        aria-pressed={!isValorados}
        onClick={() => onRankingChange('ventas')}
      >
        <ArrowTrending20Regular
          className={styles.rankingIcon}
          aria-hidden="true"
        />
        <Subtitle1 as="span" className={styles.rankingLabel}>
          Top 10 más vendidos
        </Subtitle1>
      </button>
    </fieldset>
  )
}

RankingSwitcher.propTypes = {
  ranking: PropTypes.oneOf(['valorados', 'ventas']).isRequired,
  onRankingChange: PropTypes.func.isRequired,
  styles: PropTypes.object.isRequired,
}

function RankingSubtitle({ isValorados, styles }) {
  const mensaje = isValorados
    ? 'La selección de ESIBuy, con las mejores opiniones de los clientes.'
    : 'Los productos disponibles que más unidades han vendido.'

  return <Text className={styles.subtitle}>{mensaje}</Text>
}

RankingSubtitle.propTypes = {
  isValorados: PropTypes.bool.isRequired,
  styles: PropTypes.object.isRequired,
}

function CardCaption({ rank, product, ranking, styles }) {
  const isValorados = ranking === 'valorados'

  return (
    <>
      <span
        className={mergeClasses(
          styles.captionRank,
          rank === 1 && styles.captionFirst,
        )}
      >
        {rank}
      </span>

      <div className={styles.captionInfo}>
        <div className={styles.captionName}>{product.nombre}</div>

        {isValorados ? (
          <div className={styles.captionRating}>
            <Star16Filled className={styles.star} fontSize="1em" />
            {formatRating(product.valoracion)}
          </div>
        ) : (
          <div className={mergeClasses(styles.captionRating, styles.captionSales)}>
            <ArrowTrending20Regular fontSize="1em" />
            {product.unidades} vendidas
          </div>
        )}
      </div>
    </>
  )
}

CardCaption.propTypes = {
  rank: PropTypes.number.isRequired,
  product: featuredProductPropType.isRequired,
  ranking: PropTypes.oneOf(['valorados', 'ventas']).isRequired,
  styles: PropTypes.object.isRequired,
}

// Imagen de reserva de la banda: el mismo dibujo de «sin imagen» que las tarjetas del catálogo, pequeño y centrado en
// una tesela 4:3 con fondo neutro (la banda recorta las imágenes para llenar la tesela).
const IMAGEN_RESERVA =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 160 120'%3E%3Crect width='160' height='120' fill='%23f0f0f0'/%3E%3Cg transform='translate(62 42) scale(1.5)'%3E%3Cpath d='M3 3l18 18M10 12l-4 6h12l-3-4-2 2M6 6h11a2 2 0 0 1 2 2v8' fill='none' stroke='%23999999' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/g%3E%3C/svg%3E"

// Las imágenes se resuelven como en el resto del catálogo (resolveImageUrl): las subidas se guardan como
// /api/product-images/<id> y, en la app de Android, sin la dirección del backend apuntaban a la propia app. Un producto
// sin imagen ya no desaparece del ranking: sale con la de reserva.
function createShowcaseCards(products, ranking, styles) {
  return products
    .map((product, index) => ({ product, rank: index + 1 }))
    .map(({ product, rank }) => ({
      src: product.imagen ? resolveImageUrl(product.imagen) : IMAGEN_RESERVA,
      alt: product.nombre,
      caption: (
        <CardCaption
          rank={rank}
          product={product}
          ranking={ranking}
          styles={styles}
        />
      ),
      product,
    }))
}

function RankingVisual({
  failed,
  products,
  cards,
  isValorados,
  styles,
  onSelect,
}) {
  if (failed) {
    return (
      <Text role="alert" className={styles.emptyState}>
        No se ha podido cargar este ranking. Inténtalo de nuevo más tarde.
      </Text>
    )
  }

  if (products.length === 0) {
    const mensaje = isValorados
      ? 'Aún no hay productos valorados.'
      : 'Aún no hay productos vendidos.'

    return (
      <Text className={styles.emptyState}>
        {mensaje}
      </Text>
    )
  }

  const label = isValorados
    ? 'Los mejor valorados en movimiento'
    : 'Los más vendidos en movimiento'

  return (
    <section aria-label={label}>
      {/* La banda se mueve en horizontal: deslizar sobre ella no debe ir atrás (useGestoAtras) */}
      <TiltedGridHero
        data-sin-gesto-atras=""
        className={styles.band}
        images={cards}
        fallbackSrc={IMAGEN_RESERVA}
        onSelect={onSelect}
        tileHeight={56}
        aspectRatio={4 / 3}
        gap={5}
        axis={50}
        curve={68}
        speed={4}
      />
    </section>
  )
}

RankingVisual.propTypes = {
  failed: PropTypes.bool.isRequired,
  products: PropTypes.arrayOf(featuredProductPropType).isRequired,
  cards: PropTypes.arrayOf(PropTypes.object).isRequired,
  isValorados: PropTypes.bool.isRequired,
  styles: PropTypes.object.isRequired,
  onSelect: PropTypes.func.isRequired,
}

function RankingMetric({ product, isValorados, styles }) {
  if (isValorados) {
    return (
      <span className={styles.rating}>
        <Star16Filled aria-hidden="true" />
        <Text weight="semibold" size={200}>
          {formatRating(product.valoracion)}
        </Text>
      </span>
    )
  }

  return (
    <span className={mergeClasses(styles.rating, styles.captionSales)}>
      <ArrowTrending20Regular aria-hidden="true" />
      <Text weight="semibold" size={200}>
        {product.unidades} vendidas
      </Text>
    </span>
  )
}

RankingMetric.propTypes = {
  product: featuredProductPropType.isRequired,
  isValorados: PropTypes.bool.isRequired,
  styles: PropTypes.object.isRequired,
}

function RankingList({ products, isValorados, styles }) {
  const label = isValorados
    ? 'Top 10 mejor valorados'
    : 'Top 10 más vendidos'

  return (
    <ul className={styles.list} aria-label={label}>
      {products.map((product, index) => (
        <li key={product.id}>
          <Link
            to={getProductDetailPath(product.id)}
            className={styles.button}
          >
            <span className={styles.rank}>{index + 1}</span>

            <Text weight="semibold" size={300}>
              {product.nombre}
            </Text>

            <RankingMetric
              product={product}
              isValorados={isValorados}
              styles={styles}
            />
          </Link>
        </li>
      ))}
    </ul>
  )
}

RankingList.propTypes = {
  products: PropTypes.arrayOf(featuredProductPropType).isRequired,
  isValorados: PropTypes.bool.isRequired,
  styles: PropTypes.object.isRequired,
}

export default function FeaturedShowcase({
  products,
  ranking,
  failed,
  onRankingChange,
}) {
  const styles = useStyles()
  const navigate = useNavigate()
  const isValorados = ranking === 'valorados'

  const cards = createShowcaseCards(products, ranking, styles)

  const handleSelect = (card) => {
    navigate(getProductDetailPath(card.product.id))
  }

  return (
    <section
      className={styles.section}
      aria-label="Rankings destacados de productos"
    >
      <div className={styles.header}>
        <RankingSwitcher
          ranking={ranking}
          onRankingChange={onRankingChange}
          styles={styles}
        />

        <RankingSubtitle
          isValorados={isValorados}
          styles={styles}
        />
      </div>

      <div className={styles.stage}>
        <RankingVisual
          failed={failed}
          products={products}
          cards={cards}
          isValorados={isValorados}
          styles={styles}
          onSelect={handleSelect}
        />

        <RankingList
          products={products}
          isValorados={isValorados}
          styles={styles}
        />
      </div>
    </section>
  )
}

FeaturedShowcase.propTypes = {
  products: PropTypes.arrayOf(featuredProductPropType).isRequired,
  ranking: PropTypes.oneOf(['valorados', 'ventas']).isRequired,
  failed: PropTypes.bool.isRequired,
  onRankingChange: PropTypes.func.isRequired,
}
