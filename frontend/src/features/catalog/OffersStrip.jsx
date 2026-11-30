import PropTypes from 'prop-types'
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { Button, Text, makeStyles, mergeClasses, tokens } from '@fluentui/react-components'
import {
  ArrowLeft20Regular,
  ArrowRight20Regular,
  ArrowTrending20Regular,
  Pause20Regular,
  Play20Regular,
  Star16Filled,
  Tag24Regular,
} from '@fluentui/react-icons'
import { getCatalogProduct, getCatalogProducts, getFeaturedProducts, getMostSoldProducts } from '../../api/products'
import { useApiQuery } from '../../hooks/useApiQuery'
import { ANCHO_TARJETA } from './CatalogCarousel'
import ProductCard from './ProductCard'

const PEDIDOS = 50
const MINIMO_OFERTAS = 3
const ANCHO_PANTALLA_PX = 1600
const ANCHO_TARJETA_PX = 288
const SEPARACION_TARJETAS_PX = 24

const useStyles = makeStyles({
  section: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalM,
    width: '100%',
    boxSizing: 'border-box',
    margin: '0 auto',
    maxWidth: '1320px',
  },
  head: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: tokens.spacingHorizontalM,
    flexWrap: 'wrap',
  },
  tabs: {
    display: 'flex',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: tokens.spacingHorizontalXS,
    minWidth: 0,
  },
  tab: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalS,
    minHeight: '44px',
    padding: `0 ${tokens.spacingHorizontalM}`,
    border: '1px solid transparent',
    borderRadius: tokens.borderRadiusCircular,
    backgroundColor: 'transparent',
    color: tokens.colorNeutralForeground2,
    font: 'inherit',
    fontSize: tokens.fontSizeBase400,
    fontWeight: tokens.fontWeightSemibold,
    cursor: 'pointer',
    ':hover': { backgroundColor: '#FFF0E2', color: '#8f3d0c' },
    ':focus-visible': { outline: `2px solid ${tokens.colorStrokeFocus2}`, outlineOffset: '2px' },
  },
  tabSelected: {
    color: '#8f3d0c',
    backgroundColor: '#FFF0E2',
    borderColor: '#F3C39F',
  },
  tabIcon: {
    color: '#c65b17',
    flexShrink: 0,
  },
  controls: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalXS,
    flexShrink: 0,
  },
  emptyState: {
    display: 'grid',
    placeItems: 'center',
    minHeight: '160px',
    padding: tokens.spacingHorizontalXL,
    textAlign: 'center',
    color: tokens.colorNeutralForeground2,
  },
  viewport: {
    overflow: 'hidden',
    paddingTop: tokens.spacingVerticalXS,
    paddingBottom: tokens.spacingVerticalM,
    '@media (prefers-reduced-motion: reduce)': {
      overflowX: 'auto',
    },
  },
  viewportStatic: {
    overflowX: 'auto',
    scrollBehavior: 'smooth',
    scrollSnapType: 'x mandatory',
    scrollbarWidth: 'none',
    '&::-webkit-scrollbar': { display: 'none' },
  },
  row: {
    display: 'flex',
    gap: tokens.spacingHorizontalL,
    width: 'max-content',
    margin: 0,
    padding: 0,
    listStyleType: 'none',
    animationName: {
      from: { transform: 'translateX(calc(-50% - 8px))' },
      to: { transform: 'translateX(0)' },
    },
    animationDuration: '70s',
    animationTimingFunction: 'linear',
    animationIterationCount: 'infinite',
    '@media (prefers-reduced-motion: reduce)': {
      animationName: 'none',
    },
  },
  staticRow: {
    animationName: 'none',
    animationDuration: '0s',
  },
  item: {
    flexShrink: 0,
    width: ANCHO_TARJETA,
    display: 'flex',
    scrollSnapAlign: 'start',
  },
})

// Las tarjetas repetidas de ofertas se pueden pulsar con el ratón o el dedo, pero no reciben foco de teclado.
function useSinTabulador(lista, activa) {
  useEffect(() => {
    if (!activa) return undefined
    const quitar = () =>
      lista.current
        .querySelectorAll('li[aria-hidden="true"] a, li[aria-hidden="true"] button')
        .forEach((control) => control.setAttribute('tabindex', '-1'))
    quitar()
    const observador = new MutationObserver(quitar)
    observador.observe(lista.current, { childList: true, subtree: true })
    return () => observador.disconnect()
  }, [lista, activa])
}

const loadSalesRanking = async () => {
  const ranking = await getMostSoldProducts()
  return Promise.all(ranking.slice(0, 10).map(async ({ productoId, unidades }) => ({
    ...await getCatalogProduct(productoId),
    unidades,
  })))
}

const loadFeaturedRanking = async () => {
  const ranking = await getFeaturedProducts(10)
  return Promise.all(ranking.map(async (product) => {
    const detail = await getCatalogProduct(product.id)
    return {
      ...product,
      ...detail,
      valoracion: product.valoracion ?? detail.valoracion,
    }
  }))
}

export default function OffersStrip({
  categoryNames,
  favoritos,
  onAddFavorite,
  onRemoveFavorite,
  enAlgunaLista,
  onSaveToList,
}) {
  const styles = useStyles()
  const headingId = useId()
  const offersFetcher = useCallback(() => getCatalogProducts({ sort: 'nombre', order: 'asc', page: 1, size: PEDIDOS }), [])
  const offersQuery = useApiQuery(offersFetcher)
  const [activeTab, setActiveTab] = useState('ofertas')
  const [rankings, setRankings] = useState({
    ventas: { data: null, loading: false, failed: false },
    valorados: { data: null, loading: false, failed: false },
  })
  const [pausedByUser, setPausedByUser] = useState(false)
  const [pointerInside, setPointerInside] = useState(false)
  const [focusInside, setFocusInside] = useState(false)
  const listRef = useRef(null)
  const viewportRef = useRef(null)
  const tabsRef = useRef(null)
  const loadingRankings = useRef(new Set())

  const loadRanking = useCallback(async (tab) => {
    if (rankings[tab].data || loadingRankings.current.has(tab)) return
    loadingRankings.current.add(tab)
    setRankings((current) => ({ ...current, [tab]: { ...current[tab], loading: true, failed: false } }))
    try {
      const data = tab === 'ventas' ? await loadSalesRanking() : await loadFeaturedRanking()
      setRankings((current) => ({ ...current, [tab]: { data, loading: false, failed: false } }))
    } catch {
      setRankings((current) => ({ ...current, [tab]: { data: null, loading: false, failed: true } }))
    } finally {
      loadingRankings.current.delete(tab)
    }
  }, [rankings])

  const offers = (offersQuery.data?.items ?? []).filter((product) => product.descuento)
  const products = activeTab === 'ofertas'
    ? offers
    : activeTab === 'ventas'
      ? (rankings.ventas.data ?? [])
      : (rankings.valorados.data ?? [])
  const activeQuery = activeTab === 'ofertas' ? offersQuery : rankings[activeTab]
  const hasLoop = activeTab === 'ofertas' && offers.length >= MINIMO_OFERTAS
  useSinTabulador(listRef, hasLoop)

  const paused = pausedByUser || pointerInside || focusInside
  const copies = hasLoop ? Math.max(1, Math.ceil(ANCHO_PANTALLA_PX / (offers.length * ANCHO_TARJETA_PX))) : 1
  const cards = hasLoop
    ? [0, 1].flatMap((half) =>
      Array.from({ length: copies }, (_, copy) => offers.map((product) => ({ product, copy, half }))).flat(),
    )
    : products.map((product) => ({ product, copy: 0, half: 0 }))

  const tabs = [
    { id: 'ofertas', label: 'Ofertas', icon: <Tag24Regular /> },
    { id: 'ventas', label: 'Más vendidos', icon: <ArrowTrending20Regular /> },
    { id: 'valorados', label: 'Mejor valorados', icon: <Star16Filled /> },
  ]
  const moverCarrusel = (direccion) => {
    viewportRef.current?.scrollBy({
      left: direccion * (ANCHO_TARJETA_PX + SEPARACION_TARJETAS_PX),
      behavior: 'smooth',
    })
  }

  return (
    <section aria-label="Productos destacados" className={styles.section}>
      <div className={styles.head}>
        <div ref={tabsRef} className={styles.tabs} role="tablist" aria-label="Productos destacados">
          {tabs.map(({ id, label, icon }) => (
            <button
              key={id}
              id={`${headingId}-tab-${id}`}
              type="button"
              role="tab"
              aria-selected={activeTab === id}
              tabIndex={activeTab === id ? 0 : -1}
              aria-controls={`${headingId}-panel`}
              className={mergeClasses(styles.tab, activeTab === id && styles.tabSelected)}
              onClick={() => {
                setActiveTab(id)
                if (id !== 'ofertas') loadRanking(id)
                if (viewportRef.current) viewportRef.current.scrollLeft = 0
              }}
              onKeyDown={(event) => {
                if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
                event.preventDefault()
                const currentIndex = tabs.findIndex((tab) => tab.id === activeTab)
                const offset = event.key === 'ArrowRight' ? 1 : -1
                const nextIndex = (currentIndex + offset + tabs.length) % tabs.length
                const nextTab = tabs[nextIndex]
                setActiveTab(nextTab.id)
                if (nextTab.id !== 'ofertas') loadRanking(nextTab.id)
                viewportRef.current.scrollLeft = 0
                tabsRef.current?.querySelectorAll('[role="tab"]')[nextIndex]?.focus()
              }}
            >
              <span className={styles.tabIcon} aria-hidden="true">{icon}</span>
              {label}
            </button>
          ))}
        </div>
        <div className={styles.controls}>
          {activeTab === 'ofertas' ? (
            <Button
              appearance="subtle"
              icon={pausedByUser ? <Play20Regular /> : <Pause20Regular />}
              aria-pressed={pausedByUser}
              onClick={() => setPausedByUser((value) => !value)}
            >
              {pausedByUser ? 'Reanudar' : 'Pausar'}
            </Button>
          ) : (
            <>
              <Button appearance="subtle" icon={<ArrowLeft20Regular />} aria-label="Productos anteriores" onClick={() => moverCarrusel(-1)} />
              <Button appearance="subtle" icon={<ArrowRight20Regular />} aria-label="Productos siguientes" onClick={() => moverCarrusel(1)} />
            </>
          )}
        </div>
      </div>
      <div
        ref={viewportRef}
        id={`${headingId}-panel`}
        role="tabpanel"
        aria-labelledby={`${headingId}-tab-${activeTab}`}
        className={mergeClasses(styles.viewport, activeTab !== 'ofertas' && styles.viewportStatic)}
        onPointerEnter={activeTab === 'ofertas' ? () => setPointerInside(true) : undefined}
        onPointerLeave={activeTab === 'ofertas' ? () => setPointerInside(false) : undefined}
        onFocus={activeTab === 'ofertas' ? (event) => setFocusInside(event.target.matches(':focus-visible')) : undefined}
        onBlur={activeTab === 'ofertas' ? () => setFocusInside(false) : undefined}
      >
        {activeQuery.failed ? (
          <Text role="alert" className={styles.emptyState}>No se han podido cargar estos productos.</Text>
        ) : activeQuery.loading || !activeQuery.data ? (
          <Text className={styles.emptyState}>Cargando productos destacados…</Text>
        ) : products.length === 0 ? (
          <Text className={styles.emptyState}>
            {activeTab === 'ofertas' ? 'Aún no hay ofertas disponibles.' : 'Todavía no hay productos para mostrar.'}
          </Text>
        ) : (
          <ul
            ref={listRef}
            aria-label={activeTab === 'ofertas' ? 'Productos en oferta' : activeTab === 'ventas' ? 'Más vendidos' : 'Mejor valorados'}
            className={mergeClasses(styles.row, activeTab !== 'ofertas' && styles.staticRow)}
            style={{ animationPlayState: paused ? 'paused' : 'running' }}
          >
            {cards.map(({ product, copy, half }, index) => {
              const repeated = half > 0 || copy > 0
              return (
                <li
                  key={`${half}-${copy}-${product.id}`}
                  className={styles.item}
                  aria-hidden={repeated ? true : undefined}
                  onMouseDown={repeated ? (event) => event.preventDefault() : undefined}
                >
                  <ProductCard
                    product={product}
                    offerStyle={activeTab === 'ofertas'}
                    rankBadge={activeTab === 'ofertas' ? undefined : index + 1}
                    highlightRating={activeTab === 'valorados'}
                    categoryName={categoryNames.get(product.categoriaId)}
                    favorite={favoritos.has(product.id)}
                    onAddFavorite={onAddFavorite}
                    onRemoveFavorite={onRemoveFavorite}
                    inList={enAlgunaLista.has(product.id)}
                    onSaveToList={onSaveToList}
                  />
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </section>
  )
}

OffersStrip.propTypes = {
  categoryNames: PropTypes.instanceOf(Map).isRequired,
  favoritos: PropTypes.instanceOf(Set).isRequired,
  onAddFavorite: PropTypes.func.isRequired,
  onRemoveFavorite: PropTypes.func.isRequired,
  enAlgunaLista: PropTypes.instanceOf(Set).isRequired,
  onSaveToList: PropTypes.func.isRequired,
}
