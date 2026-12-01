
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
import {
  getCatalogProduct,
  getCatalogProducts,
  getFeaturedProducts,
  getMostSoldProducts,
} from '../../api/products'
import { useApiQuery } from '../../hooks/useApiQuery'
import ProductCard from './ProductCard'

const PEDIDOS = 50
const MINIMO_OFERTAS = 3
const ANCHO_PANTALLA_PX = 1600
const ANCHO_TARJETA_PX = 288
const SEPARACION_TARJETAS_PX = 24

const TABS = [
  { id: 'ofertas', label: 'Ofertas', Icon: Tag24Regular },
  { id: 'ventas', label: 'Más vendidos', Icon: ArrowTrending20Regular },
  { id: 'valorados', label: 'Mejor valorados', Icon: Star16Filled },
]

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
    '@media (max-width: 600px)': {
      display: 'block',
    },
  },
  tabs: {
    display: 'flex',
    alignItems: 'center',
    flexWrap: 'nowrap',
    gap: tokens.spacingHorizontalXS,
    minWidth: 0,
    width: '100%',
    flex: '1 1 100%',
    maxWidth: '100%',
    overflowX: 'visible',
  },
  tab: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalS,
    minHeight: '44px',
    padding: `0 ${tokens.spacingHorizontalM}`,
    flex: '1 1 0',
    justifyContent: 'center',
    minWidth: 0,
    border: '1px solid transparent',
    borderRadius: tokens.borderRadiusCircular,
    backgroundColor: 'transparent',
    color: tokens.colorNeutralForeground2,
    font: 'inherit',
    fontSize: tokens.fontSizeBase400,
    fontWeight: tokens.fontWeightSemibold,
    cursor: 'pointer',
    ':hover': {
      backgroundColor: '#FFF0E2',
      color: '#8f3d0c',
    },
    ':focus-visible': {
      outline: `2px solid ${tokens.colorStrokeFocus2}`,
      outlineOffset: '2px',
    },
    '@media (max-width: 600px)': {
      minHeight: '40px',
      gap: tokens.spacingHorizontalXXS,
      paddingLeft: tokens.spacingHorizontalXS,
      paddingRight: tokens.spacingHorizontalXS,
      fontSize: tokens.fontSizeBase200,
      whiteSpace: 'nowrap',
    },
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
    '&::-webkit-scrollbar': {
      display: 'none',
    },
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
    width: 'min(272px, 78vw)',
    display: 'flex',
    scrollSnapAlign: 'start',
    '@media (max-width: 600px)': {
      width: 'min(220px, 64vw)',
    },
  },
})

// -----------------------------------------------------------------------------
// Carga de datos
// -----------------------------------------------------------------------------

const loadSalesRanking = async () => {
  const ranking = await getMostSoldProducts()

  return Promise.all(
    ranking.slice(0, 10).map(async ({ productoId, unidades }) => {
      const product = await getCatalogProduct(productoId)

      return {
        ...product,
        unidades,
      }
    }),
  )
}

const loadFeaturedRanking = async () => {
  const ranking = await getFeaturedProducts(10)

  return Promise.all(
    ranking.map(async (product) => {
      const detail = await getCatalogProduct(product.id)

      return {
        ...product,
        ...detail,
        valoracion: product.valoracion ?? detail.valoracion,
      }
    }),
  )
}

const loadRankingData = async (tab) => {
  if (tab === 'ventas') {
    return loadSalesRanking()
  }

  return loadFeaturedRanking()
}

// Gestiona la carga diferida de los rankings.
function useRankings() {
  const [rankings, setRankings] = useState({
    ventas: { data: null, loading: false, failed: false },
    valorados: { data: null, loading: false, failed: false },
  })

  const loadingRankings = useRef(new Set())

  const loadRanking = useCallback(async (tab) => {
    if (rankings[tab].data || loadingRankings.current.has(tab)) {
      return
    }

    loadingRankings.current.add(tab)

    setRankings((current) => ({
      ...current,
      [tab]: {
        ...current[tab],
        loading: true,
        failed: false,
      },
    }))

    try {
      const data = await loadRankingData(tab)

      setRankings((current) => ({
        ...current,
        [tab]: {
          data,
          loading: false,
          failed: false,
        },
      }))
    } catch {
      setRankings((current) => ({
        ...current,
        [tab]: {
          data: null,
          loading: false,
          failed: true,
        },
      }))
    } finally {
      loadingRankings.current.delete(tab)
    }
  }, [rankings])

  return {
    rankings,
    loadRanking,
  }
}

// -----------------------------------------------------------------------------
// Gestión de las tarjetas repetidas
// -----------------------------------------------------------------------------

function calcularCopias(ofertas, tieneBucle) {
  if (!tieneBucle) {
    return 1
  }

  return Math.max(
    1,
    Math.ceil(ANCHO_PANTALLA_PX / (ofertas.length * ANCHO_TARJETA_PX)),
  )
}

function crearTarjetasRepetidas(ofertas, copias) {
  const tarjetas = []

  for (let mitad = 0; mitad < 2; mitad += 1) {
    for (let copia = 0; copia < copias; copia += 1) {
      ofertas.forEach((product) => {
        tarjetas.push({
          product,
          copy: copia,
          half: mitad,
        })
      })
    }
  }

  return tarjetas
}

function crearTarjetas(products) {
  return products.map((product) => ({
    product,
    copy: 0,
    half: 0,
  }))
}

function obtenerTarjetas(activeTab, ofertas, products, copias) {
  if (activeTab === 'ofertas' && ofertas.length >= MINIMO_OFERTAS) {
    return crearTarjetasRepetidas(ofertas, copias)
  }

  return crearTarjetas(products)
}

// Las tarjetas repetidas se pueden pulsar con el ratón o el dedo, pero no reciben el foco: ni con el tabulador ni al
// pulsarlas. Se hace desde un efecto porque las tarjetas cambian sus controles (p. ej. al añadir al carrito).
function useRepetidasSinFoco(listRef, activa) {
  useEffect(() => {
    const lista = listRef.current
    if (!activa || !lista) return undefined

    const quitarDelTabulador = () =>
      lista
        .querySelectorAll('li[aria-hidden="true"] a, li[aria-hidden="true"] button')
        .forEach((control) => control.setAttribute('tabindex', '-1'))
    const evitarFoco = (evento) => {
      if (evento.target.closest('li[aria-hidden="true"]')) evento.preventDefault()
    }

    quitarDelTabulador()
    const observador = new MutationObserver(quitarDelTabulador)
    observador.observe(lista, { childList: true, subtree: true })
    lista.addEventListener('mousedown', evitarFoco)

    return () => {
      observador.disconnect()
      lista.removeEventListener('mousedown', evitarFoco)
    }
  }, [listRef, activa])
}

// La cinta se para con el ratón encima o con el foco del teclado dentro. Un clic también deja el foco en el botón
// pulsado, pero no debe dejarla parada: por eso solo cuenta el foco visible.
function usePausaPorInteraccion(viewportRef, activa) {
  const [conRaton, setConRaton] = useState(false)
  const [conTeclado, setConTeclado] = useState(false)

  useEffect(() => {
    const zona = viewportRef.current
    if (!activa || !zona) return undefined

    const escuchas = {
      pointerenter: () => setConRaton(true),
      pointerleave: () => setConRaton(false),
      focusin: (evento) => setConTeclado(evento.target.matches(':focus-visible')),
      focusout: () => setConTeclado(false),
    }
    const entradas = Object.entries(escuchas)
    entradas.forEach(([tipo, escucha]) => zona.addEventListener(tipo, escucha))

    return () => entradas.forEach(([tipo, escucha]) => zona.removeEventListener(tipo, escucha))
  }, [viewportRef, activa])

  return activa && (conRaton || conTeclado)
}

// -----------------------------------------------------------------------------
// Pestañas
// -----------------------------------------------------------------------------

function FeaturedTabs({
  activeTab,
  headingId,
  onSelectTab,
}) {
  const styles = useStyles()
  const tabsRef = useRef(null)

  const handleKeyDown = (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') {
      return
    }

    event.preventDefault()

    const currentIndex = TABS.findIndex((tab) => tab.id === activeTab)
    const offset = event.key === 'ArrowRight' ? 1 : -1
    const nextIndex = (currentIndex + offset + TABS.length) % TABS.length

    onSelectTab(TABS[nextIndex].id)

    tabsRef.current
      ?.querySelectorAll('[role="tab"]')[nextIndex]
      ?.focus()
  }

  return (
    <div
      ref={tabsRef}
      className={styles.tabs}
      role="tablist"
      aria-label="Productos destacados"
    >
      {TABS.map(({ id, label, Icon }) => (
        <button
          key={id}
          id={`${headingId}-tab-${id}`}
          type="button"
          role="tab"
          aria-selected={activeTab === id}
          tabIndex={activeTab === id ? 0 : -1}
          aria-controls={`${headingId}-panel`}
          className={mergeClasses(
            styles.tab,
            activeTab === id && styles.tabSelected,
          )}
          onClick={() => onSelectTab(id)}
          onKeyDown={handleKeyDown}
        >
          <span className={styles.tabIcon} aria-hidden="true">
            <Icon />
          </span>
          {label}
        </button>
      ))}
    </div>
  )
}

FeaturedTabs.propTypes = {
  activeTab: PropTypes.string.isRequired,
  headingId: PropTypes.string.isRequired,
  onSelectTab: PropTypes.func.isRequired,
}

// -----------------------------------------------------------------------------
// Controles del carrusel
// -----------------------------------------------------------------------------

function OffersControls({
  activeTab,
  pausedByUser,
  onTogglePause,
  onMove,
}) {
  const styles = useStyles()

  if (activeTab === 'ofertas') {
    return (
      <div className={styles.controls}>
        <Button
          appearance="subtle"
          icon={pausedByUser ? <Play20Regular /> : <Pause20Regular />}
          aria-pressed={pausedByUser}
          onClick={onTogglePause}
        >
          {pausedByUser ? 'Reanudar' : 'Pausar'}
        </Button>
      </div>
    )
  }

  return (
    <div className={styles.controls}>
      <Button
        appearance="subtle"
        icon={<ArrowLeft20Regular />}
        aria-label="Productos anteriores"
        onClick={() => onMove(-1)}
      />

      <Button
        appearance="subtle"
        icon={<ArrowRight20Regular />}
        aria-label="Productos siguientes"
        onClick={() => onMove(1)}
      />
    </div>
  )
}

OffersControls.propTypes = {
  activeTab: PropTypes.string.isRequired,
  pausedByUser: PropTypes.bool.isRequired,
  onTogglePause: PropTypes.func.isRequired,
  onMove: PropTypes.func.isRequired,
}

// -----------------------------------------------------------------------------
// Presentación de productos
// -----------------------------------------------------------------------------

function obtenerEtiquetaProductos(activeTab) {
  const etiquetas = {
    ofertas: 'Productos en oferta',
    ventas: 'Más vendidos',
    valorados: 'Mejor valorados',
  }

  return etiquetas[activeTab]
}

function obtenerPosicion(activeTab, index) {
  if (activeTab === 'ofertas') {
    return undefined
  }

  return index + 1
}

function OfferProductList({
  cards,
  activeTab,
  categoryNames,
  favoritos,
  onAddFavorite,
  onRemoveFavorite,
  enAlgunaLista,
  onSaveToList,
  listRef,
  paused,
}) {
  const styles = useStyles()

  return (
    <ul
      ref={listRef}
      aria-label={obtenerEtiquetaProductos(activeTab)}
      className={mergeClasses(
        styles.row,
        activeTab !== 'ofertas' && styles.staticRow,
      )}
      style={{ animationPlayState: paused ? 'paused' : 'running' }}
    >
      {cards.map(({ product, copy, half }, index) => {
        const repeated = half > 0 || copy > 0

        return (
          <li
            key={`${half}-${copy}-${product.id}`}
            className={styles.item}
            aria-hidden={repeated ? true : undefined}
          >
            <ProductCard
              product={product}
              offerStyle={activeTab === 'ofertas'}
              rankBadge={obtenerPosicion(activeTab, index)}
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
  )
}

OfferProductList.propTypes = {
  cards: PropTypes.arrayOf(
    PropTypes.shape({
      product: PropTypes.object.isRequired,
      copy: PropTypes.number.isRequired,
      half: PropTypes.number.isRequired,
    }),
  ).isRequired,
  activeTab: PropTypes.string.isRequired,
  categoryNames: PropTypes.instanceOf(Map).isRequired,
  favoritos: PropTypes.instanceOf(Set).isRequired,
  onAddFavorite: PropTypes.func.isRequired,
  onRemoveFavorite: PropTypes.func.isRequired,
  enAlgunaLista: PropTypes.instanceOf(Set).isRequired,
  onSaveToList: PropTypes.func.isRequired,
  listRef: PropTypes.object.isRequired,
  paused: PropTypes.bool.isRequired,
}

// -----------------------------------------------------------------------------
// Estados de carga y errores
// -----------------------------------------------------------------------------

function ProductsContent({
  query,
  products,
  cards,
  activeTab,
  categoryNames,
  favoritos,
  onAddFavorite,
  onRemoveFavorite,
  enAlgunaLista,
  onSaveToList,
  listRef,
  paused,
}) {
  const styles = useStyles()

  if (query.failed) {
    return (
      <Text role="alert" className={styles.emptyState}>
        No se han podido cargar estos productos.
      </Text>
    )
  }

  if (query.loading || !query.data) {
    return (
      <Text className={styles.emptyState}>
        Cargando productos destacados…
      </Text>
    )
  }

  if (products.length === 0) {
    const mensaje = activeTab === 'ofertas'
      ? 'Aún no hay ofertas disponibles.'
      : 'Todavía no hay productos para mostrar.'

    return (
      <Text className={styles.emptyState}>
        {mensaje}
      </Text>
    )
  }

  return (
    <OfferProductList
      cards={cards}
      activeTab={activeTab}
      categoryNames={categoryNames}
      favoritos={favoritos}
      onAddFavorite={onAddFavorite}
      onRemoveFavorite={onRemoveFavorite}
      enAlgunaLista={enAlgunaLista}
      onSaveToList={onSaveToList}
      listRef={listRef}
      paused={paused}
    />
  )
}

ProductsContent.propTypes = {
  query: PropTypes.object.isRequired,
  products: PropTypes.array.isRequired,
  cards: PropTypes.array.isRequired,
  activeTab: PropTypes.string.isRequired,
  categoryNames: PropTypes.instanceOf(Map).isRequired,
  favoritos: PropTypes.instanceOf(Set).isRequired,
  onAddFavorite: PropTypes.func.isRequired,
  onRemoveFavorite: PropTypes.func.isRequired,
  enAlgunaLista: PropTypes.instanceOf(Set).isRequired,
  onSaveToList: PropTypes.func.isRequired,
  listRef: PropTypes.object.isRequired,
  paused: PropTypes.bool.isRequired,
}

// -----------------------------------------------------------------------------
// Carrusel de productos
// -----------------------------------------------------------------------------

function OffersViewport({
  activeTab,
  headingId,
  query,
  products,
  cards,
  categoryNames,
  favoritos,
  onAddFavorite,
  onRemoveFavorite,
  enAlgunaLista,
  onSaveToList,
  paused,
  listRef,
  viewportRef,
}) {
  const styles = useStyles()
  const isOffers = activeTab === 'ofertas'

  return (
    <div
      ref={viewportRef}
      id={`${headingId}-panel`}
      role="tabpanel"
      aria-labelledby={`${headingId}-tab-${activeTab}`}
      className={mergeClasses(
        styles.viewport,
        !isOffers && styles.viewportStatic,
      )}
    >
      <ProductsContent
        query={query}
        products={products}
        cards={cards}
        activeTab={activeTab}
        categoryNames={categoryNames}
        favoritos={favoritos}
        onAddFavorite={onAddFavorite}
        onRemoveFavorite={onRemoveFavorite}
        enAlgunaLista={enAlgunaLista}
        onSaveToList={onSaveToList}
        listRef={listRef}
        paused={paused}
      />
    </div>
  )
}

OffersViewport.propTypes = {
  activeTab: PropTypes.string.isRequired,
  headingId: PropTypes.string.isRequired,
  query: PropTypes.object.isRequired,
  products: PropTypes.array.isRequired,
  cards: PropTypes.array.isRequired,
  categoryNames: PropTypes.instanceOf(Map).isRequired,
  favoritos: PropTypes.instanceOf(Set).isRequired,
  onAddFavorite: PropTypes.func.isRequired,
  onRemoveFavorite: PropTypes.func.isRequired,
  enAlgunaLista: PropTypes.instanceOf(Set).isRequired,
  onSaveToList: PropTypes.func.isRequired,
  paused: PropTypes.bool.isRequired,
  listRef: PropTypes.object.isRequired,
  viewportRef: PropTypes.object.isRequired,
}

// -----------------------------------------------------------------------------
// Componente principal
// -----------------------------------------------------------------------------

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

  const offersFetcher = useCallback(
    () => getCatalogProducts({
      sort: 'nombre',
      order: 'asc',
      page: 1,
      size: PEDIDOS,
    }),
    [],
  )

  const offersQuery = useApiQuery(offersFetcher)
  const { rankings, loadRanking } = useRankings()

  const [activeTab, setActiveTab] = useState('ofertas')
  const [pausedByUser, setPausedByUser] = useState(false)

  const listRef = useRef(null)
  const viewportRef = useRef(null)

  const offers = (offersQuery.data?.items ?? []).filter(
    (product) => product.descuento,
  )

  const products = activeTab === 'ofertas'
    ? offers
    : rankings[activeTab].data ?? []

  const activeQuery = activeTab === 'ofertas'
    ? offersQuery
    : rankings[activeTab]

  const hasLoop = activeTab === 'ofertas' && offers.length >= MINIMO_OFERTAS

  const interactuando = usePausaPorInteraccion(viewportRef, activeTab === 'ofertas')
  useRepetidasSinFoco(listRef, hasLoop)

  const paused = pausedByUser || interactuando
  const copies = calcularCopias(offers, hasLoop)

  const cards = obtenerTarjetas(
    activeTab,
    offers,
    products,
    copies,
  )

  const handleSelectTab = (tab) => {
    setActiveTab(tab)

    if (tab !== 'ofertas') {
      loadRanking(tab)
    }

    if (viewportRef.current) {
      viewportRef.current.scrollLeft = 0
    }
  }

  const handleMoveCarousel = (direction) => {
    const viewport = viewportRef.current
    if (!viewport) return

    const firstCardWidth = viewport.querySelector('li')?.getBoundingClientRect().width ?? ANCHO_TARJETA_PX

    viewport.scrollBy({
      left: direction * (firstCardWidth + SEPARACION_TARJETAS_PX),
      behavior: 'smooth',
    })
  }

  const handleTogglePause = () => {
    setPausedByUser((value) => !value)
  }

  return (
    <section
      aria-label="Productos destacados"
      className={styles.section}
    >
      <div className={styles.head}>
        <FeaturedTabs
          activeTab={activeTab}
          headingId={headingId}
          onSelectTab={handleSelectTab}
        />

        <OffersControls
          activeTab={activeTab}
          pausedByUser={pausedByUser}
          onTogglePause={handleTogglePause}
          onMove={handleMoveCarousel}
        />
      </div>

      <OffersViewport
        activeTab={activeTab}
        headingId={headingId}
        query={activeQuery}
        products={products}
        cards={cards}
        categoryNames={categoryNames}
        favoritos={favoritos}
        onAddFavorite={onAddFavorite}
        onRemoveFavorite={onRemoveFavorite}
        enAlgunaLista={enAlgunaLista}
        onSaveToList={onSaveToList}
        paused={paused}
        listRef={listRef}
        viewportRef={viewportRef}
      />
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
