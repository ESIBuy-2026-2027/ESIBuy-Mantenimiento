import PropTypes from 'prop-types'
import { useState } from 'react'
import {
  ArrowSortDown20Regular,
  ArrowSortUp20Regular,
  Dismiss24Regular,
  Filter20Regular,
} from '@fluentui/react-icons'
import {
  Button,
  Checkbox,
  DrawerBody,
  DrawerFooter,
  DrawerHeader,
  DrawerHeaderTitle,
  Field,
  OverlayDrawer,
  SearchBox,
  Select,
  makeStyles,
  mergeClasses,
  tokens,
} from '@fluentui/react-components'
import CategoryCombobox from '../../components/CategoryCombobox'
import { useEsMovil } from '../../hooks/useEsMovil'
import { categoryPropType } from '../../utils/propTypes'

const SORT_OPTIONS = [
  { value: 'nombre', label: 'Nombre' },
  { value: 'valoracion', label: 'Valoración' },
  { value: 'precio', label: 'Precio' },
]

const RATING_OPTIONS = [
  { value: '', label: 'Cualquiera' },
  { value: '4', label: '4 estrellas o más' },
  { value: '3', label: '3 estrellas o más' },
  { value: '2', label: '2 estrellas o más' },
]

const useStyles = makeStyles({
  bar: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalM,
    padding: '16px',
    backgroundColor: tokens.colorNeutralBackground1,
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    borderRadius: tokens.borderRadiusXLarge,
    boxShadow: tokens.shadow2,
  },
  fields: {
    display: 'grid',
    gridTemplateColumns: 'minmax(190px, 1.55fr) minmax(170px, 1.2fr) minmax(150px, 1.1fr) minmax(150px, 1fr) minmax(150px, 1fr)',
    alignItems: 'start',
    columnGap: tokens.spacingHorizontalL,
    rowGap: tokens.spacingVerticalM,
    '@media (max-width: 1050px)': {
      gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
    },
    '@media (max-width: 700px)': {
      gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
    },
    '@media (max-width: 480px)': {
      gridTemplateColumns: 'minmax(0, 1fr)',
    },
  },
  field: {
    minWidth: 0,
  },
  priceField: {
    minWidth: 0,
  },
  range: {
    position: 'relative',
    height: '32px',
    display: 'flex',
    alignItems: 'center',
    marginTop: '1px',
    padding: '0 8px',
  },
  rangeTrack: {
    position: 'absolute',
    left: '8px',
    right: '8px',
    height: '4px',
    borderRadius: tokens.borderRadiusCircular,
    backgroundColor: tokens.colorNeutralStroke2,
  },
  rangeInput: {
    appearance: 'none',
    position: 'absolute',
    left: '0',
    top: '0',
    width: '100%',
    height: '32px',
    margin: 0,
    background: 'transparent',
    pointerEvents: 'none',
    outlineOffset: '3px',
    '&::-webkit-slider-runnable-track': {
      height: '4px',
      background: 'transparent',
    },
    '&::-moz-range-track': {
      height: '4px',
      background: 'transparent',
    },
    '&::-webkit-slider-thumb': {
      appearance: 'none',
      width: '16px',
      height: '16px',
      marginTop: '-6px',
      border: '2px solid white',
      borderRadius: tokens.borderRadiusCircular,
      backgroundColor: tokens.colorBrandBackground,
      boxShadow: tokens.shadow2,
      pointerEvents: 'auto',
      cursor: 'pointer',
    },
    '&::-moz-range-thumb': {
      width: '13px',
      height: '13px',
      border: '2px solid white',
      borderRadius: tokens.borderRadiusCircular,
      backgroundColor: tokens.colorBrandBackground,
      boxShadow: tokens.shadow2,
      pointerEvents: 'auto',
      cursor: 'pointer',
    },
  },
  priceValues: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: '-2px',
    fontSize: tokens.fontSizeBase300,
    color: tokens.colorNeutralForeground1,
  },
  options: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: tokens.spacingHorizontalXL,
    minHeight: '28px',
    marginTop: '2px',
  },
  sort: {
    display: 'flex',
    alignItems: 'end',
    gap: tokens.spacingHorizontalXS,
    minWidth: 0,
  },
  sortField: {
    flex: 1,
    minWidth: 0,
  },
  direction: {
    minWidth: '36px',
    width: '36px',
    height: '32px',
    padding: 0,
    alignSelf: 'end',
  },
  clear: {
    marginLeft: 'auto',
  },
  // Lo que sigue es solo del móvil (CatalogFilters elige la variante con useEsMovil): sin media queries.
  mobileBar: {
    display: 'flex',
    alignItems: 'flex-end',
    gap: tokens.spacingHorizontalS,
    padding: tokens.spacingHorizontalM,
    backgroundColor: tokens.colorNeutralBackground1,
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    borderRadius: tokens.borderRadiusXLarge,
    boxShadow: tokens.shadow2,
  },
  mobileSearch: {
    flexGrow: 1,
    minWidth: 0,
  },
  mobileSearchBox: {
    width: '100%',
    minWidth: 0,
    maxWidth: 'none',
    minHeight: '44px',
  },
  mobileFilterButton: {
    flexShrink: 0,
    minHeight: '44px',
  },
  touchControl: {
    minHeight: '44px',
  },
  fieldsMovil: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalL,
  },
  optionsMovil: {
    display: 'flex',
    flexDirection: 'column',
    marginTop: tokens.spacingVerticalM,
  },
  // Pista y tiradores más grandes para moverlos con el dedo
  rangeMovil: {
    height: '44px',
  },
  rangeInputMovil: {
    height: '44px',
    '&::-webkit-slider-thumb': {
      width: '26px',
      height: '26px',
      marginTop: '-11px',
    },
    '&::-moz-range-thumb': {
      width: '22px',
      height: '22px',
    },
  },
  directionMovil: {
    minWidth: '44px',
    width: '44px',
    height: '44px',
  },
  drawer: {
    maxHeight: '85dvh',
    borderTopLeftRadius: tokens.borderRadiusXLarge,
    borderTopRightRadius: tokens.borderRadiusXLarge,
  },
  drawerClose: {
    minWidth: '44px',
    minHeight: '44px',
  },
  // Siempre a la vista bajo el contenido con scroll, por encima de la barra del sistema
  drawerFooter: {
    gap: tokens.spacingHorizontalS,
    paddingBottom: `calc(${tokens.spacingVerticalL} + env(safe-area-inset-bottom, 0px))`,
    borderTop: `1px solid ${tokens.colorNeutralStroke2}`,
  },
  drawerAction: {
    flexGrow: 1,
    minHeight: '44px',
  },
})

// Cuántos filtros hay puestos, sin contar el buscador (siempre a la vista) ni el orden: es el número del botón «Filtros».
function contarFiltros({ category, minRating, minPrice, maxPrice, priceCeiling, inStock, offersOnly }) {
  const precio = minPrice > 0 || (maxPrice !== null && maxPrice < priceCeiling)
  return [category, minRating, precio, inStock, offersOnly].filter(Boolean).length
}

// Los campos de los filtros. En escritorio, en la tarjeta de siempre; en el móvil (`movil`), dentro del cajón, en una
// columna, sin el buscador (que queda fuera, a la vista) y con controles de al menos 44 px para el dedo.
function FilterFields({ filtros, movil = false, children }) {
  const styles = useStyles()
  const {
    search,
    category,
    categories,
    minRating,
    minPrice,
    maxPrice,
    priceCeiling,
    inStock,
    offersOnly,
    sort,
    order,
    onSearchChange,
    onCategoryChange,
    onMinRatingChange,
    onPriceChange,
    onInStockChange,
    onOffersOnlyChange,
    onSortChange,
    onOrderChange,
  } = filtros
  const ascending = order === 'asc'
  const sliderMax = Math.max(1, Math.ceil(priceCeiling))
  const displayedMaxPrice = maxPrice === null ? priceCeiling : Math.min(maxPrice, priceCeiling)
  const minPercent = (minPrice / sliderMax) * 100
  const maxPercent = (displayedMaxPrice / sliderMax) * 100
  const control = movil ? styles.touchControl : undefined
  const rangeInput = mergeClasses(styles.rangeInput, movil && styles.rangeInputMovil)

  const changeMin = (event) => {
    const next = Math.min(Number(event.target.value), displayedMaxPrice)
    onPriceChange(next, maxPrice)
  }
  const changeMax = (event) => {
    const next = Math.max(Number(event.target.value), minPrice)
    onPriceChange(minPrice, next >= priceCeiling ? null : next)
  }

  return (
    <>
      <div className={movil ? styles.fieldsMovil : styles.fields}>
        {!movil && (
          <Field label="Buscar por nombre" className={styles.field}>
            <SearchBox
              value={search}
              placeholder="Escribe el nombre de un producto"
              onChange={(_event, data) => onSearchChange(data.value)}
            />
          </Field>
        )}

        <Field label="Categoría" className={styles.field}>
          <CategoryCombobox
            className={control}
            value={category}
            categories={categories}
            allLabel="Todas las categorías"
            onChange={onCategoryChange}
          />
        </Field>

        <Field label="Precio" className={styles.priceField}>
          <div className={mergeClasses(styles.range, movil && styles.rangeMovil)}>
            <div
              className={styles.rangeTrack}
              style={{
                background: `linear-gradient(to right, ${tokens.colorNeutralStroke2} ${minPercent}%, ${tokens.colorBrandBackground} ${minPercent}%, ${tokens.colorBrandBackground} ${maxPercent}%, ${tokens.colorNeutralStroke2} ${maxPercent}%)`,
              }}
            />
            <input
              className={rangeInput}
              type="range"
              min="0"
              max={sliderMax}
              step="1"
              value={minPrice}
              aria-label="Precio mínimo"
              onChange={changeMin}
            />
            <input
              className={rangeInput}
              type="range"
              min="0"
              max={sliderMax}
              step="1"
              value={displayedMaxPrice}
              aria-label="Precio máximo"
              onChange={changeMax}
            />
          </div>
          <div className={styles.priceValues} aria-live="polite">
            <span>{minPrice.toLocaleString('es-ES')} €</span>
            <span>{displayedMaxPrice.toLocaleString('es-ES')} €</span>
          </div>
        </Field>

        <Field label="Valoración mínima" className={styles.field}>
          <Select
            className={control}
            value={minRating}
            onChange={(_event, data) => onMinRatingChange(data.value)}
          >
            {RATING_OPTIONS.map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </Field>

        <div className={styles.sort}>
          <Field label="Ordenar por" className={styles.sortField}>
            <Select className={control} value={sort} onChange={(_event, data) => onSortChange(data.value)}>
              {SORT_OPTIONS.map(({ value, label }) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          </Field>
          <Button
            className={mergeClasses(styles.direction, movil && styles.directionMovil)}
            appearance="subtle"
            icon={ascending ? <ArrowSortUp20Regular /> : <ArrowSortDown20Regular />}
            aria-label={ascending ? 'Orden ascendente' : 'Orden descendente'}
            title={ascending ? 'Orden ascendente' : 'Orden descendente'}
            onClick={() => onOrderChange(ascending ? 'desc' : 'asc')}
          />
        </div>
      </div>

      <div className={movil ? styles.optionsMovil : styles.options}>
        <Checkbox
          className={control}
          checked={inStock}
          label="Solo en stock"
          onChange={(_event, data) => onInStockChange(data.checked)}
        />
        <Checkbox
          className={control}
          checked={offersOnly}
          label="Solo ofertas"
          onChange={(_event, data) => onOffersOnlyChange(data.checked)}
        />
        {children}
      </div>
    </>
  )
}

FilterFields.propTypes = {
  filtros: PropTypes.object.isRequired,
  movil: PropTypes.bool,
  children: PropTypes.node,
}

// En el móvil: el buscador y un botón «Filtros» que abre un cajón desde abajo con el resto. Los filtros se siguen
// aplicando al momento, como en escritorio: «Ver resultados» solo cierra el cajón para ver los productos.
function MobileCatalogFilters({ filtros }) {
  const styles = useStyles()
  const [abierto, setAbierto] = useState(false)
  const { search, filtersActive, onSearchChange, onClearFilters } = filtros
  const puestos = contarFiltros(filtros)
  const cerrar = () => setAbierto(false)

  return (
    <section className={styles.mobileBar} aria-label="Filtros del catálogo">
      <Field label="Buscar por nombre" className={styles.mobileSearch}>
        <SearchBox
          className={styles.mobileSearchBox}
          value={search}
          placeholder="Escribe el nombre de un producto"
          onChange={(_event, data) => onSearchChange(data.value)}
        />
      </Field>

      <Button
        className={styles.mobileFilterButton}
        icon={<Filter20Regular />}
        aria-haspopup="dialog"
        onClick={() => setAbierto(true)}
      >
        {puestos > 0 ? `Filtros (${puestos})` : 'Filtros'}
      </Button>

      <OverlayDrawer
        position="bottom"
        size="medium"
        open={abierto}
        onOpenChange={(_event, data) => setAbierto(data.open)}
        className={styles.drawer}
        aria-label="Filtros"
      >
        <DrawerHeader>
          <DrawerHeaderTitle
            action={
              <Button
                className={styles.drawerClose}
                appearance="subtle"
                aria-label="Cerrar filtros"
                icon={<Dismiss24Regular />}
                onClick={cerrar}
              />
            }
          >
            Filtros
          </DrawerHeaderTitle>
        </DrawerHeader>

        <DrawerBody>
          <FilterFields filtros={filtros} movil />
        </DrawerBody>

        <DrawerFooter className={styles.drawerFooter}>
          <Button className={styles.drawerAction} disabled={!filtersActive} onClick={onClearFilters}>
            Limpiar filtros
          </Button>
          <Button className={styles.drawerAction} appearance="primary" onClick={cerrar}>
            Ver resultados
          </Button>
        </DrawerFooter>
      </OverlayDrawer>
    </section>
  )
}

MobileCatalogFilters.propTypes = {
  filtros: PropTypes.object.isRequired,
}

// Filtros del catálogo organizados en una fila principal y una fila compacta de opciones; en el móvil, en un cajón.
export default function CatalogFilters({
  search,
  category,
  categories,
  minRating,
  minPrice,
  maxPrice,
  priceCeiling,
  inStock,
  offersOnly,
  filtersActive,
  sort,
  order,
  onSearchChange,
  onCategoryChange,
  onMinRatingChange,
  onPriceChange,
  onInStockChange,
  onOffersOnlyChange,
  onClearFilters,
  onSortChange,
  onOrderChange,
}) {
  const styles = useStyles()
  const esMovil = useEsMovil()
  const filtros = {
    search,
    category,
    categories,
    minRating,
    minPrice,
    maxPrice,
    priceCeiling,
    inStock,
    offersOnly,
    filtersActive,
    sort,
    order,
    onSearchChange,
    onCategoryChange,
    onMinRatingChange,
    onPriceChange,
    onInStockChange,
    onOffersOnlyChange,
    onClearFilters,
    onSortChange,
    onOrderChange,
  }

  if (esMovil) {
    return <MobileCatalogFilters filtros={filtros} />
  }

  return (
    <section className={styles.bar} aria-label="Filtros del catálogo">
      <FilterFields filtros={filtros}>
        {filtersActive && (
          <Button className={styles.clear} appearance="subtle" onClick={onClearFilters}>
            Limpiar filtros
          </Button>
        )}
      </FilterFields>
    </section>
  )
}

CatalogFilters.propTypes = {
  search: PropTypes.string.isRequired,
  category: PropTypes.string.isRequired,
  categories: PropTypes.arrayOf(categoryPropType).isRequired,
  minRating: PropTypes.string.isRequired,
  minPrice: PropTypes.number.isRequired,
  maxPrice: PropTypes.number,
  priceCeiling: PropTypes.number.isRequired,
  inStock: PropTypes.bool.isRequired,
  offersOnly: PropTypes.bool.isRequired,
  filtersActive: PropTypes.bool.isRequired,
  sort: PropTypes.string.isRequired,
  order: PropTypes.oneOf(['asc', 'desc']).isRequired,
  onSearchChange: PropTypes.func.isRequired,
  onCategoryChange: PropTypes.func.isRequired,
  onMinRatingChange: PropTypes.func.isRequired,
  onPriceChange: PropTypes.func.isRequired,
  onInStockChange: PropTypes.func.isRequired,
  onOffersOnlyChange: PropTypes.func.isRequired,
  onClearFilters: PropTypes.func.isRequired,
  onSortChange: PropTypes.func.isRequired,
  onOrderChange: PropTypes.func.isRequired,
}
