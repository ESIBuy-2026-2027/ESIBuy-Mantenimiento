import PropTypes from 'prop-types'
import { Link, useNavigate } from 'react-router-dom'
import { Subtitle1, Text, makeStyles, mergeClasses, tokens } from '@fluentui/react-components'
import { ArrowTrending20Regular, Star16Filled, Trophy20Filled } from '@fluentui/react-icons'
import TiltedGridHero from '../../components/TiltedGridHero'
import { getProductDetailPath } from '../../routes/paths'
import { formatRating } from '../../utils/format'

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
    borderBottom: `1px solid ${tokens.colorNeutralStroke2}`,
  },
  rankingHeading: {
    margin: 0,
    minWidth: 0,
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
  // Sin marco: la banda se difumina por los lados sobre el fondo de la página.
  band: {
    height: '260px',
    '@media (min-width: 600px)': {
      height: '320px',
    },
    '@media (min-width: 1100px)': {
      height: '380px',
    },
  },
  // La misma lista de productos, para el teclado y los lectores de pantalla: la banda se mueve y solo se puede
  // pulsar con el ratón. Está siempre en la página, pero solo se ve cuando se navega por ella con el teclado.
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
  // Lo que se dibuja sobre cada tarjeta de la animación. En `em`: la banda fija el tamaño de letra según el
  // tamaño de la tarjeta.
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

function CardCaption({ rank, product, ranking, styles }) {
  return (
    <>
      <span className={mergeClasses(styles.captionRank, rank === 1 && styles.captionFirst)}>{rank}</span>
      <div className={styles.captionInfo}>
        <div className={styles.captionName}>{product.nombre}</div>
        {ranking === 'valorados' ? (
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

export default function FeaturedShowcase({ products, ranking, failed, onRankingChange }) {
  const styles = useStyles()
  const navigate = useNavigate()
  const cards = products
    .map((product, index) => ({ product, rank: index + 1 }))
    .filter(({ product }) => product.imagen)
    .map(({ product, rank }) => ({
      src: product.imagen,
      alt: product.nombre,
      caption: <CardCaption rank={rank} product={product} ranking={ranking} styles={styles} />,
      product,
    }))
  const isValorados = ranking === 'valorados'

  return (
    <section className={styles.section} aria-label="Rankings destacados de productos">
      <div className={styles.header}>
        <div className={styles.rankingSwitcher} role="group" aria-label="Selecciona un ranking de productos">
          <h2 className={styles.rankingHeading}>
            <button
              type="button"
              className={mergeClasses(styles.rankingButton, isValorados && styles.rankingButtonSelected)}
              aria-pressed={isValorados}
              onClick={() => onRankingChange('valorados')}
            >
              <Trophy20Filled className={mergeClasses(styles.rankingIcon, styles.trophy)} />
              <Subtitle1 as="span" className={styles.rankingLabel}>Top 10 mejor valorados</Subtitle1>
            </button>
          </h2>
          <h2 className={styles.rankingHeading}>
            <button
              type="button"
              className={mergeClasses(styles.rankingButton, !isValorados && styles.rankingButtonSelected)}
              aria-pressed={!isValorados}
              onClick={() => onRankingChange('ventas')}
            >
              <ArrowTrending20Regular className={styles.rankingIcon} />
              <Subtitle1 as="span" className={styles.rankingLabel}>Top 10 más vendidos</Subtitle1>
            </button>
          </h2>
        </div>
        <Text className={styles.subtitle}>
          {isValorados
            ? 'La selección de ESIBuy, con las mejores opiniones de los clientes.'
            : 'Los productos disponibles que más unidades han vendido.'}
        </Text>
      </div>

      <div className={styles.stage}>
        {failed ? (
          <Text role="alert" className={styles.emptyState}>
            No se ha podido cargar este ranking. Inténtalo de nuevo más tarde.
          </Text>
        ) : products.length === 0 ? (
          <Text className={styles.emptyState}>
            {isValorados ? 'Aún no hay productos valorados.' : 'Aún no hay productos vendidos.'}
          </Text>
        ) : cards.length > 0 ? (
          <section aria-label={isValorados ? 'Los mejor valorados en movimiento' : 'Los más vendidos en movimiento'}>
            <TiltedGridHero
              className={styles.band}
              images={cards}
              onSelect={(card) => navigate(getProductDetailPath(card.product.id))}
              tileHeight={56}
              aspectRatio={4 / 3}
              gap={5}
              axis={50}
              curve={68}
              speed={4}
            />
          </section>
        ) : null}

        <ul
          className={styles.list}
          aria-label={isValorados ? 'Top 10 mejor valorados' : 'Top 10 más vendidos'}
        >
          {products.map((product, index) => (
            <li key={product.id}>
              <Link to={getProductDetailPath(product.id)} className={styles.button}>
                <span className={styles.rank}>{index + 1}</span>
                <Text weight="semibold" size={300}>
                  {product.nombre}
                </Text>
                {isValorados ? (
                  <span className={styles.rating}>
                    <Star16Filled />
                    <Text weight="semibold" size={200}>{formatRating(product.valoracion)}</Text>
                  </span>
                ) : (
                  <span className={mergeClasses(styles.rating, styles.captionSales)}>
                    <ArrowTrending20Regular />
                    <Text weight="semibold" size={200}>{product.unidades} vendidas</Text>
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

CardCaption.propTypes = {
  rank: PropTypes.number.isRequired,
  product: featuredProductPropType.isRequired,
  ranking: PropTypes.oneOf(['valorados', 'ventas']).isRequired,
  styles: PropTypes.object.isRequired,
}

FeaturedShowcase.propTypes = {
  products: PropTypes.arrayOf(featuredProductPropType).isRequired,
  ranking: PropTypes.oneOf(['valorados', 'ventas']).isRequired,
  failed: PropTypes.bool.isRequired,
  onRankingChange: PropTypes.func.isRequired,
}
