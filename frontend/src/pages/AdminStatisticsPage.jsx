
import { useCallback, useState } from 'react'
import PropTypes from 'prop-types'
import {
  Badge,
  Button,
  MessageBar,
  MessageBarActions,
  MessageBarBody,
  Spinner,
  Subtitle1,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHeaderCell,
  TableRow,
  Text,
  Title1,
  makeStyles,
  tokens,
  useId,
} from '@fluentui/react-components'
import {
  ArrowLeft20Regular,
  ArrowTrending24Regular,
  Box24Regular,
  ChartMultiple24Regular,
  ShoppingBag24Regular,
  Star24Filled,
} from '@fluentui/react-icons'
import { getAdminStatistics } from '../api/statistics'
import { getAdminSeller } from '../api/adminSellers'
import { getUser } from '../api/users'
import EmptyState from '../components/EmptyState'
import LinkButton from '../components/LinkButton'
import { usePageStyles } from '../components/pageStyles'
import { useTableStyles } from '../components/tableStyles'
import { useApiQuery } from '../hooks/useApiQuery'
import { formatPrice, formatRating } from '../utils/format'
import { PATHS } from '../routes/paths'
import { UserAvatar } from '../features/account/AvatarSelector'

const ACCENT_ORANGE = '#EA580C'
const ACCENT_AMBER = '#D97706'

const useStyles = makeStyles({
  page: {
    width: '100%',
    minWidth: 0,
    maxWidth: '1320px',
    margin: '0 auto',
    boxSizing: 'border-box',
    overflowX: 'clip',
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXL,
    padding: `${tokens.spacingVerticalXL} ${tokens.spacingHorizontalL} ${tokens.spacingVerticalXXXL}`,
  },
  dashboard: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXL,
    width: '100%',
    minWidth: 0,
    animationName: {
      '0%': { opacity: 0, transform: 'translateY(12px)' },
      '100%': { opacity: 1, transform: 'translateY(0)' },
    },
    animationDuration: '420ms',
    animationTimingFunction: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
    animationFillMode: 'both',
    '@media (prefers-reduced-motion: reduce)': {
      animationName: 'none',
    },
  },
  heading: {
    margin: 0,
  },
  sectionHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalS,
  },
  blockHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: tokens.spacingHorizontalS,
  },
  iconBadge: {
    width: '36px',
    height: '36px',
    borderRadius: tokens.borderRadiusLarge,
    backgroundColor: '#FFF4EA',
    color: ACCENT_ORANGE,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  iconBadgeMuted: {
    width: '36px',
    height: '36px',
    borderRadius: tokens.borderRadiusLarge,
    backgroundColor: '#FEF3C7',
    color: ACCENT_AMBER,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  block: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalM,
    minWidth: 0,
    padding: tokens.spacingVerticalL,
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    borderTop: `3px solid ${ACCENT_AMBER}`,
    borderRadius: tokens.borderRadiusXLarge,
    backgroundColor: tokens.colorNeutralBackground1,
    boxShadow: tokens.shadow8,
    boxSizing: 'border-box',
  },
  kpiGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
    gap: tokens.spacingHorizontalM,
    '@media (max-width: 1200px)': {
      gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
    },
    '@media (max-width: 560px)': {
      gridTemplateColumns: '1fr',
    },
  },
  kpiCard: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalM,
    minWidth: 0,
    padding: tokens.spacingVerticalL,
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    borderTop: `3px solid ${ACCENT_ORANGE}`,
    borderRadius: tokens.borderRadiusXLarge,
    backgroundColor: tokens.colorNeutralBackground1,
    boxShadow: tokens.shadow8,
    transitionProperty: 'transform, box-shadow',
    transitionDuration: tokens.durationNormal,
    ':hover': {
      transform: 'translateY(-2px)',
      boxShadow: tokens.shadow16,
    },
  },
  kpiIcon: {
    width: '42px',
    height: '42px',
    borderRadius: tokens.borderRadiusLarge,
    backgroundColor: '#FFF4EA',
    color: ACCENT_ORANGE,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  kpiMeta: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXXS,
    minWidth: 0,
    margin: 0,
  },
  summaryLabel: {
    color: tokens.colorNeutralForeground2,
  },
  stockSummaryGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
    gap: tokens.spacingHorizontalM,
    '@media (max-width: 900px)': {
      gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
    },
    '@media (max-width: 520px)': {
      gridTemplateColumns: '1fr',
    },
  },
  stockSummaryItem: {
    minWidth: 0,
    margin: 0,
    padding: tokens.spacingVerticalM,
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    borderRadius: tokens.borderRadiusLarge,
    backgroundColor: tokens.colorNeutralBackground2,
  },
  stockAlerts: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
    gap: tokens.spacingHorizontalL,
    '@media (max-width: 900px)': {
      gridTemplateColumns: '1fr',
    },
  },
  stockAlert: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalM,
    minWidth: 0,
    padding: tokens.spacingVerticalM,
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    borderRadius: tokens.borderRadiusLarge,
    backgroundColor: tokens.colorNeutralBackground2,
  },
  stockAlertHeading: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: tokens.spacingHorizontalS,
  },
  kpiValue: {
    margin: 0,
    color: '#17152B',
    fontSize: tokens.fontSizeBase600,
    fontWeight: tokens.fontWeightSemibold,
    overflowWrap: 'anywhere',
  },
  chartGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
    gap: tokens.spacingHorizontalL,
    minWidth: 0,
    alignItems: 'stretch',
    '@media (max-width: 1200px)': {
      gridTemplateColumns: '1fr',
    },
  },
  chartCard: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalM,
    minWidth: 0,
    padding: tokens.spacingVerticalL,
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    borderRadius: tokens.borderRadiusXLarge,
    backgroundImage: 'linear-gradient(145deg, #FFFFFF 72%, #FFF8F1 100%)',
    boxShadow: tokens.shadow8,
  },
  chartHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: tokens.spacingHorizontalS,
  },
  chartTitleRow: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalXS,
    color: tokens.colorNeutralForeground2,
    fontSize: tokens.fontSizeBase400,
    fontWeight: tokens.fontWeightSemibold,
  },
  trendSvg: {
    display: 'block',
    width: '100%',
    height: 'auto',
    aspectRatio: '720 / 240',
    overflow: 'hidden',
  },
  chartGridLine: {
    stroke: tokens.colorNeutralStroke2,
    strokeDasharray: '3 5',
    strokeWidth: 1,
  },
  chartLabel: {
    fill: tokens.colorNeutralForeground3,
    fontSize: '12px',
    fontFamily: 'inherit',
  },
  chartArea: {
    fill: ACCENT_ORANGE,
    fillOpacity: 0.1,
  },
  chartLine: {
    fill: 'none',
    stroke: ACCENT_ORANGE,
    strokeWidth: 3,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
  },
  distributionList: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalM,
  },
  distributionRow: {
    display: 'grid',
    gridTemplateColumns: '44px minmax(0, 1fr) 88px',
    alignItems: 'center',
    gap: tokens.spacingHorizontalS,
  },
  distributionTrack: {
    appearance: 'none',
    width: '100%',
    height: '10px',
    border: 0,
    borderRadius: tokens.borderRadiusCircular,
    backgroundColor: '#F3F3F3',
    overflow: 'hidden',
    accentColor: ACCENT_AMBER,
    '::-webkit-progress-bar': {
      backgroundColor: '#F3F3F3',
      borderRadius: tokens.borderRadiusCircular,
    },
    '::-webkit-progress-value': {
      backgroundColor: ACCENT_AMBER,
      borderRadius: tokens.borderRadiusCircular,
    },
    '::-moz-progress-bar': {
      backgroundColor: ACCENT_AMBER,
      borderRadius: tokens.borderRadiusCircular,
    },
  },
  rankingGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
    gap: tokens.spacingHorizontalL,
    alignItems: 'stretch',
    minWidth: 0,
    '@media (max-width: 1200px)': {
      gridTemplateColumns: '1fr',
    },
  },
  rankingWide: {
    gridColumn: '1 / -1',
    '@media (max-width: 1200px)': {
      gridColumn: 'auto',
    },
  },
  rankingRows: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalS,
    listStyleType: 'none',
    margin: 0,
    padding: 0,
  },
  rankingHeader: {
    display: 'grid',
    gridTemplateColumns: '26px 48px minmax(0, 1fr) auto',
    gap: tokens.spacingHorizontalS,
    padding: `${tokens.spacingVerticalS} ${tokens.spacingHorizontalS}`,
    color: tokens.colorNeutralForeground2,
    backgroundColor: '#F7F5FC',
    fontWeight: tokens.fontWeightSemibold,
    fontSize: tokens.fontSizeBase200,
  },
  rankingHeaderSeller: {
    gridTemplateColumns: '26px 48px minmax(130px, 1fr) minmax(160px, 1fr) minmax(180px, 1.2fr) minmax(150px, 1fr) auto',
  },
  rankingHeadingRight: {
    textAlign: 'right',
  },
  rankingRow: {
    display: 'grid',
    gridTemplateColumns: '26px 48px minmax(0, 1fr) auto',
    alignItems: 'center',
    gap: tokens.spacingHorizontalS,
    minWidth: 0,
    padding: tokens.spacingVerticalS,
    borderBottom: `1px solid ${tokens.colorNeutralStroke2}`,
  },
  rankingSellerRow: {
    gridTemplateColumns: '26px 48px minmax(130px, 1fr) minmax(160px, 1fr) minmax(180px, 1.2fr) minmax(150px, 1fr) auto',
  },
  rankNumber: {
    width: '26px',
    height: '26px',
    borderRadius: tokens.borderRadiusCircular,
    backgroundColor: '#FEF3C7',
    color: ACCENT_ORANGE,
    fontVariantNumeric: 'tabular-nums',
    textAlign: 'center',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: tokens.fontWeightSemibold,
  },
  rankGold: {
    color: '#8A5A00',
    backgroundColor: '#FDE68A',
  },
  rankSilver: {
    color: '#52525B',
    backgroundColor: '#E4E4E7',
  },
  rankBronze: {
    color: '#8C4A20',
    backgroundColor: '#EFC3A2',
  },
  productThumb: {
    width: '44px',
    height: '44px',
    borderRadius: tokens.borderRadiusMedium,
    objectFit: 'cover',
    backgroundColor: '#FFF4EA',
  },
  productFallback: {
    width: '44px',
    height: '44px',
    borderRadius: tokens.borderRadiusMedium,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF4EA',
    color: ACCENT_ORANGE,
  },
  rankingName: {
    display: 'flex',
    flexDirection: 'column',
    minWidth: 0,
    overflow: 'hidden',
  },
  rankingSeller: {
    color: tokens.colorNeutralForeground2,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  rankingMetric: {
    color: tokens.colorNeutralForeground2,
    textAlign: 'right',
    whiteSpace: 'nowrap',
  },
})

function StatsBlock({
  title,
  icon,
  muted = false,
  aside,
  className = '',
  children,
}) {
  const styles = useStyles()
  const titleId = useId('bloque')

  return (
    <section
      aria-labelledby={titleId}
      className={`${styles.block} ${className}`}
    >
      <div className={styles.blockHeader}>
        <div className={styles.sectionHeader}>
          <span
            className={muted ? styles.iconBadgeMuted : styles.iconBadge}
            aria-hidden="true"
          >
            {icon}
          </span>
          <Subtitle1 as="h3" id={titleId} className={styles.heading}>
            {title}
          </Subtitle1>
        </div>
        {aside}
      </div>
      {children}
    </section>
  )
}

StatsBlock.propTypes = {
  title: PropTypes.string.isRequired,
  icon: PropTypes.element.isRequired,
  muted: PropTypes.bool,
  aside: PropTypes.node,
  className: PropTypes.string,
  children: PropTypes.node.isRequired,
}

function SummaryBlock({ ventas, valoracionMedia, totalValoraciones }) {
  const styles = useStyles()

  const indicadores = [
    {
      etiqueta: 'Pedidos',
      valor: ventas.pedidos,
      icono: <ShoppingBag24Regular />,
    },
    {
      etiqueta: 'Unidades vendidas',
      valor: ventas.unidadesVendidas,
      icono: <Box24Regular />,
    },
    {
      etiqueta: 'Ingresos',
      valor: formatPrice(ventas.ingresos),
      icono: <ArrowTrending24Regular />,
    },
    {
      etiqueta: 'Valoración media',
      valor: valoracionMedia === null
        ? 'Sin valoraciones'
        : `${formatRating(valoracionMedia)} de 5`,
      icono: <Star24Filled />,
      detalle: `${totalValoraciones} valoraciones`,
    },
  ]

  return (
    <section
      className={styles.kpiGrid}
      aria-label="Indicadores clave"
    >
      {indicadores.map(({ etiqueta, valor, icono, detalle }) => (
        <div key={etiqueta} className={styles.kpiCard}>
          <span className={styles.kpiIcon} aria-hidden="true">
            {icono}
          </span>
          <dl className={styles.kpiMeta}>
            <dt className={styles.summaryLabel}>{etiqueta}</dt>
            <dd className={styles.kpiValue}>{valor}</dd>
            {detalle && (
              <dd>
                <Text size={200}>{detalle}</Text>
              </dd>
            )}
          </dl>
        </div>
      ))}
    </section>
  )
}

SummaryBlock.propTypes = {
  ventas: PropTypes.shape({
    pedidos: PropTypes.number.isRequired,
    unidadesVendidas: PropTypes.number.isRequired,
    ingresos: PropTypes.number.isRequired,
  }).isRequired,
  valoracionMedia: PropTypes.number,
  totalValoraciones: PropTypes.number.isRequired,
}

function getDateTextAnchor(totalItems, index) {
  if (totalItems === 1) return 'middle'
  if (index === 0) return 'start'
  if (index === totalItems - 1) return 'end'
  return 'middle'
}

function SalesTrendChart({ items }) {
  const styles = useStyles()
  const valores = items.map((punto) => punto.unidades)
  const maximo = Math.max(4, Math.ceil(Math.max(...valores, 1) / 4) * 4)

  const alto = 240
  const ancho = 720
  const margenIzquierdo = 48
  const margenDerecho = 18
  const margenSuperior = 18
  const margenInferior = 38

  const anchoGrafico = ancho - margenIzquierdo - margenDerecho
  const altoGrafico = alto - margenSuperior - margenInferior

  const coords = valores.map((valor, indice) => ({
    x: items.length < 2
      ? margenIzquierdo + anchoGrafico / 2
      : margenIzquierdo + (indice * anchoGrafico) / (items.length - 1),
    y: margenSuperior + altoGrafico - (valor / maximo) * altoGrafico,
  }))

  const linea = coords
    .map(({ x, y }, indice) => `${indice === 0 ? 'M' : 'L'} ${x} ${y}`)
    .join(' ')

  const area = coords.length > 0
    ? `${linea} L ${coords.at(-1).x} ${margenSuperior + altoGrafico} L ${coords[0].x} ${margenSuperior + altoGrafico} Z`
    : ''

  const hayVentas = items.some((punto) => punto.unidades > 0)

  const fecha = (valor) => new Date(`${valor}T00:00:00`).toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'short',
  })

  const descripcionDatos = items
    .map((punto) => `${fecha(punto.fecha)}: ${punto.unidades} unidades`)
    .join('; ')

  return (
    <section
      className={styles.chartCard}
      aria-label="Evolución de ventas"
    >
      <div className={styles.chartHeader}>
        <div className={styles.chartTitleRow}>
          <ChartMultiple24Regular style={{ color: ACCENT_ORANGE }} />
          <Text weight="semibold">
            Evolución de ventas · últimos 7 días
          </Text>
        </div>
      </div>

      {hayVentas ? (
        <>
          <svg
            className={styles.trendSvg}
            viewBox={`0 0 ${ancho} ${alto}`}
            aria-hidden="true"
          >
            {[0, 1, 2, 3, 4].map((indice) => {
              const y = margenSuperior + (altoGrafico * indice) / 4
              const etiqueta = Math.round(maximo * (1 - indice / 4))

              return (
                <g key={indice}>
                  <line
                    className={styles.chartGridLine}
                    x1={margenIzquierdo}
                    x2={ancho - margenDerecho}
                    y1={y}
                    y2={y}
                  />
                  <text
                    className={styles.chartLabel}
                    x={margenIzquierdo - 10}
                    y={y + 4}
                    textAnchor="end"
                  >
                    {etiqueta}
                  </text>
                </g>
              )
            })}

            <path className={styles.chartArea} d={area} />
            <path className={styles.chartLine} d={linea} />

            {coords.map(({ x, y }, indice) => (
              <circle
                key={items[indice].fecha}
                cx={x}
                cy={y}
                r="4"
                fill="white"
                stroke={ACCENT_ORANGE}
                strokeWidth="2"
              />
            ))}

            {items.map((punto, indice) => (
              <text
                key={punto.fecha}
                className={styles.chartLabel}
                x={coords[indice].x}
                y={alto - 8}
                textAnchor={getDateTextAnchor(items.length, indice)}
              >
                {fecha(punto.fecha)}
              </text>
            ))}
          </svg>

          <Text size={200}>
            Unidades vendidas por día: {descripcionDatos}
          </Text>
        </>
      ) : (
        <EmptyState
          icon={<ShoppingBag24Regular />}
          headingLevel="h4"
          title="Sin ventas en los últimos 7 días"
          description="La evolución se mostrará cuando haya ventas en este período."
        />
      )}
    </section>
  )
}

SalesTrendChart.propTypes = {
  items: PropTypes.arrayOf(PropTypes.object).isRequired,
}

function RatingDistributionCard({ items, total }) {
  const styles = useStyles()

  return (
    <section
      className={styles.chartCard}
      aria-label="Distribución de valoraciones"
    >
      <div className={styles.chartTitleRow}>
        <Star24Filled style={{ color: ACCENT_ORANGE }} />
        <Text weight="semibold">Distribución de valoraciones</Text>
      </div>

      {total > 0 ? (
        <>
          <div className={styles.distributionList}>
            {[5, 4, 3, 2, 1].map((estrellas) => {
              const puntuacion = items.find(
                (item) => item.puntuacion === estrellas,
              )
              const cantidad = puntuacion?.numero ?? 0
              const porcentaje = puntuacion?.porcentaje ?? 0

              return (
                <div key={estrellas} className={styles.distributionRow}>
                  <Text size={200}>{estrellas} ★</Text>

                  <progress
                    className={styles.distributionTrack}
                    max={100}
                    value={porcentaje}
                    aria-label={`${estrellas} estrellas`}
                  />

                  <Text size={200} className={styles.rankingMetric}>
                    {cantidad} ({Math.round(porcentaje)}%)
                  </Text>
                </div>
              )
            })}
          </div>

          <Text size={200}>{total} valoraciones en total</Text>
        </>
      ) : (
        <EmptyState
          icon={<Star24Filled />}
          headingLevel="h4"
          title="Sin valoraciones"
          description="La distribución aparecerá cuando haya valoraciones de productos."
        />
      )}
    </section>
  )
}

RatingDistributionCard.propTypes = {
  items: PropTypes.arrayOf(PropTypes.object).isRequired,
  total: PropTypes.number.isRequired,
}

function renderRankingVisual(item, kind, isProduct, styles) {
  if (isProduct && item.imagen) {
    return (
      <img
        className={styles.productThumb}
        src={item.imagen}
        alt=""
        loading="lazy"
      />
    )
  }

  if (kind === 'seller') {
    return (
      <UserAvatar
        value={item.avatar}
        name={item.nombreComercial}
        size={40}
      />
    )
  }

  return (
    <span className={styles.productFallback} aria-hidden="true">
      <ShoppingBag24Regular />
    </span>
  )
}

function getRankingMetric(item, kind) {
  if (kind === 'sales') {
    return item.unidades
  }

  const numeroValoraciones = item.numero ?? item.numeroValoraciones

  return `${formatRating(item.media)} (${numeroValoraciones})`
}

function RankingBlock({
  title,
  icon,
  muted = false,
  items,
  kind,
  emptyTitle,
  emptyDescription,
  wide = false,
}) {
  const styles = useStyles()
  const [mostrarTodos, setMostrarTodos] = useState(false)

  const visible = mostrarTodos ? items : items.slice(0, 3)
  const isProduct = kind !== 'seller'

  const itemName = (item) => (
    kind === 'seller' ? item.nombreComercial : item.nombre
  )

  const itemId = (item) => (
    kind === 'seller' ? item.vendedorId : item.productoId
  )

  const rightHeading = kind === 'sales' ? 'Unidades' : 'Valoración'

  return (
    <StatsBlock
      title={title}
      icon={icon}
      muted={muted}
      className={wide ? styles.rankingWide : ''}
    >
      {items.length > 0 ? (
        <>
          <div
            className={`${styles.rankingHeader} ${kind === 'seller' ? styles.rankingHeaderSeller : ''}`}
            aria-hidden="true"
          >
            <span>#</span>
            <span />
            <span>{kind === 'seller' ? 'Vendedor' : 'Producto'}</span>

            {kind === 'seller' && (
              <>
                <span>Titular</span>
                <span>Correo</span>
                <span>Categoría principal</span>
              </>
            )}

            <span className={styles.rankingHeadingRight}>
              {rightHeading}
            </span>
          </div>

          <ol className={styles.rankingRows}>
            {visible.map((item, indice) => (
              <li
                key={itemId(item)}
                className={`${styles.rankingRow} ${kind === 'seller' ? styles.rankingSellerRow : ''}`}
              >
                <span
                  className={`${styles.rankNumber} ${[
                    styles.rankGold,
                    styles.rankSilver,
                    styles.rankBronze,
                  ][indice] ?? ''}`}
                >
                  {indice + 1}
                </span>

                {renderRankingVisual(item, kind, isProduct, styles)}

                <div
                  className={styles.rankingName}
                  title={itemName(item)}
                >
                  <Text weight="semibold">{itemName(item)}</Text>

                  {isProduct && (
                    <Text size={200} className={styles.rankingSeller}>
                      Vendedor: {item.nombreVendedor}
                    </Text>
                  )}
                </div>

                {kind === 'seller' && (
                  <Text size={200} className={styles.rankingSeller}>
                    {item.nombreCompleto || '—'}
                  </Text>
                )}

                {kind === 'seller' && (
                  <Text
                    size={200}
                    className={styles.rankingSeller}
                    title={item.email}
                  >
                    {item.email || '—'}
                  </Text>
                )}

                {kind === 'seller' && (
                  <Text size={200} className={styles.rankingSeller}>
                    {item.categoriaPrincipal || 'Sin categoría'}
                  </Text>
                )}

                <Text size={200} className={styles.rankingMetric}>
                  {getRankingMetric(item, kind)}
                </Text>
              </li>
            ))}
          </ol>

          {items.length > 3 && (
            <Button
              appearance="subtle"
              aria-expanded={mostrarTodos}
              onClick={() => setMostrarTodos((actual) => !actual)}
            >
              {mostrarTodos ? 'Mostrar menos' : 'Ver ranking completo'}
            </Button>
          )}
        </>
      ) : (
        <EmptyState
          icon={kind === 'sales' ? <ShoppingBag24Regular /> : <Star24Filled />}
          headingLevel="h4"
          title={emptyTitle}
          description={emptyDescription}
        />
      )}
    </StatsBlock>
  )
}

RankingBlock.propTypes = {
  title: PropTypes.string.isRequired,
  icon: PropTypes.element.isRequired,
  muted: PropTypes.bool,
  items: PropTypes.arrayOf(PropTypes.object).isRequired,
  kind: PropTypes.oneOf(['sales', 'rating', 'seller']).isRequired,
  emptyTitle: PropTypes.string.isRequired,
  emptyDescription: PropTypes.string.isRequired,
  wide: PropTypes.bool,
}

function RankingTable({ label, rows }) {
  const tableStyles = useTableStyles()

  return (
    <div className={tableStyles.wrapper}>
      <Table aria-label={label}>
        <TableHeader>
          <TableRow>
            <TableHeaderCell>Producto</TableHeaderCell>
            <TableHeaderCell>Vendedor</TableHeaderCell>
            <TableHeaderCell>Stock</TableHeaderCell>
          </TableRow>
        </TableHeader>

        <TableBody>
          {rows.map((producto) => (
            <TableRow
              key={producto.productoId}
              className={tableStyles.row}
            >
              <TableCell className={tableStyles.name}>
                <Text weight="semibold">{producto.nombre}</Text>
              </TableCell>
              <TableCell>{producto.nombreVendedor}</TableCell>
              <TableCell>
                {producto.stock === 0
                  ? 'Sin stock'
                  : `${producto.stock} unidades`}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

RankingTable.propTypes = {
  label: PropTypes.string.isRequired,
  rows: PropTypes.arrayOf(PropTypes.shape({
    productoId: PropTypes.string.isRequired,
    nombre: PropTypes.string.isRequired,
    nombreVendedor: PropTypes.string.isRequired,
    stock: PropTypes.number.isRequired,
  })).isRequired,
}

function StockBlock({ stock }) {
  const styles = useStyles()

  const indicadores = [
    ['Productos', stock.productos],
    ['Sin stock', stock.sinStock],
    ['Stock bajo', stock.stockBajo],
    ['No disponibles', stock.noDisponibles],
  ]

  const alertas = [
    {
      titulo: 'Productos con stock bajo',
      productos: stock.productosConStockBajo,
      vacio: 'No hay productos con stock bajo en la plataforma.',
    },
    {
      titulo: 'Productos sin stock',
      productos: stock.productosSinStock,
      vacio: 'No hay productos sin stock en la plataforma.',
    },
  ]

  return (
    <StatsBlock
      title="Stock global"
      icon={<ShoppingBag24Regular />}
    >
      <div className={styles.stockSummaryGrid}>
        {indicadores.map(([etiqueta, valor]) => (
          <dl key={etiqueta} className={styles.stockSummaryItem}>
            <dt className={styles.summaryLabel}>{etiqueta}</dt>
            <dd className={styles.kpiValue}>{valor}</dd>
          </dl>
        ))}
      </div>

      <Text size={200}>
        Se considera stock bajo tener entre 1 y 5 unidades.
      </Text>

      <div className={styles.stockAlerts}>
        {alertas.map((alerta) => (
          <section
            key={alerta.titulo}
            className={styles.stockAlert}
            aria-label={alerta.titulo}
          >
            <div className={styles.stockAlertHeading}>
              <Subtitle1 as="h4" className={styles.heading}>
                {alerta.titulo}
              </Subtitle1>
              <Badge>{alerta.productos.length}</Badge>
            </div>

            {alerta.productos.length > 0 ? (
              <RankingTable
                label={alerta.titulo}
                rows={alerta.productos}
              />
            ) : (
              <Text>{alerta.vacio}</Text>
            )}
          </section>
        ))}
      </div>
    </StatsBlock>
  )
}

StockBlock.propTypes = {
  stock: PropTypes.shape({
    productos: PropTypes.number.isRequired,
    sinStock: PropTypes.number.isRequired,
    stockBajo: PropTypes.number.isRequired,
    noDisponibles: PropTypes.number.isRequired,
    productosConStockBajo: PropTypes.arrayOf(PropTypes.object).isRequired,
    productosSinStock: PropTypes.arrayOf(PropTypes.object).isRequired,
  }).isRequired,
}

export default function AdminStatisticsPage() {
  const pageStyles = usePageStyles()
  const styles = useStyles()

  const fetcher = useCallback(async () => {
    const statistics = await getAdminStatistics()

    const sellers = await Promise.all(
      statistics.vendedoresMejorValorados.map(async (seller) => {
        const [profile, user] = await Promise.all([
          getAdminSeller(seller.vendedorId).catch(() => null),
          getUser(seller.vendedorId).catch(() => null),
        ])

        return {
          ...seller,
          avatar: user?.avatar ?? seller.avatar,
          nombreCompleto: [user?.nombre, user?.apellidos]
            .filter(Boolean)
            .join(' '),
          email: user?.email,
          categoriaPrincipal: profile?.categoriaPrincipal,
        }
      }),
    )

    return {
      ...statistics,
      vendedoresMejorValorados: sellers,
    }
  }, [])

  const { data, failed, retry } = useApiQuery(fetcher)

  return (
    <main className={styles.page}>
      <div className={pageStyles.heading}>
        <div className={pageStyles.titleBlock}>
          <Title1 as="h1" className={pageStyles.title}>
            Estadísticas de la plataforma
          </Title1>

          <Text className={pageStyles.subtitle}>
            Analiza el rendimiento global de ventas y valoraciones.
          </Text>
        </div>

        <LinkButton
          to={PATHS.ADMIN}
          appearance="subtle"
          icon={<ArrowLeft20Regular />}
        >
          Volver al panel
        </LinkButton>
      </div>

      <section
        aria-label="Estadísticas de la plataforma"
        className={styles.dashboard}
      >
        {failed && (
          <MessageBar intent="error">
            <MessageBarBody>
              No se han podido cargar las estadísticas. Inténtalo de nuevo.
            </MessageBarBody>

            <MessageBarActions>
              <Button onClick={retry}>Reintentar</Button>
            </MessageBarActions>
          </MessageBar>
        )}

        {!data && !failed && (
          <Spinner label="Cargando estadísticas…" />
        )}

        {data && (
          <>
            <section aria-label="Rendimiento global">
              <SummaryBlock
                ventas={data.ventas}
                valoracionMedia={data.valoraciones.media}
                totalValoraciones={data.valoraciones.total}
              />
            </section>

            <div className={styles.chartGrid}>
              <SalesTrendChart items={data.ventas.evolucion} />

              <RatingDistributionCard
                items={data.valoraciones.distribucion}
                total={data.valoraciones.total}
              />
            </div>

            <section
              className={styles.rankingGrid}
              aria-label="Rankings globales"
            >
              <RankingBlock
                title="Top 10 productos más vendidos"
                icon={<ArrowTrending24Regular />}
                items={data.productosMasVendidos}
                kind="sales"
                emptyTitle="Sin datos de ventas"
                emptyDescription="Aún no hay productos vendidos."
              />

              <RankingBlock
                title="Top 10 productos mejor valorados"
                icon={<Star24Filled />}
                muted
                items={data.productosMejorValorados}
                kind="rating"
                emptyTitle="Sin valoraciones"
                emptyDescription="Aún no hay productos valorados."
              />

              <RankingBlock
                title="Top 10 vendedores mejor valorados"
                icon={<Star24Filled />}
                items={data.vendedoresMejorValorados}
                kind="seller"
                wide
                emptyTitle="Sin valoraciones"
                emptyDescription="Aún no hay vendedores con productos valorados."
              />
            </section>

            <StockBlock stock={data.stock} />
          </>
        )}
      </section>
    </main>
  )
}
