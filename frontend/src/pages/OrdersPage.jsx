import { useCallback, useState } from 'react'
import {
  Badge,
  Button,
  Card,
  MessageBar,
  MessageBarActions,
  MessageBarBody,
  Spinner,
  Text,
  Title1,
  makeStyles,
  mergeClasses,
  tokens,
} from '@fluentui/react-components'
import { Receipt24Regular } from '@fluentui/react-icons'
import { Link } from 'react-router-dom'
import { getOrders } from '../api/orders'
import EmptyState from '../components/EmptyState'
import LinkButton from '../components/LinkButton'
import Pagination from '../components/Pagination'
import { usePageStyles } from '../components/pageStyles'
import { etiquetaDeEstado } from '../features/orders/orderStatus'
import { useOrderStatusStyles } from '../features/orders/orderStatusStyles'
import { useApiQuery } from '../hooks/useApiQuery'
import { PATHS, getOrderDetailPath } from '../routes/paths'
import { formatDate, formatPrice } from '../utils/format'

const PAGE_SIZE = 10

const useStyles = makeStyles({
  list: {
    listStyle: 'none',
    margin: 0,
    padding: 0,
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalM,
  },
  // El estado va en el centro de la tarjeta, entre los datos del pedido y el total. En el móvil, el estado y el total
  // bajan a una segunda línea.
  order: {
    display: 'grid',
    gridTemplateColumns: '1fr auto 1fr',
    gridTemplateAreas: '"info estado total"',
    alignItems: 'center',
    columnGap: tokens.spacingHorizontalL,
    rowGap: tokens.spacingVerticalM,
    '@media (max-width: 767px)': {
      gridTemplateColumns: '1fr auto',
      gridTemplateAreas: '"info info" "estado total"',
    },
  },
  orderText: {
    gridArea: 'info',
    display: 'flex',
    flexDirection: 'column',
    minWidth: 0,
  },
  estado: {
    gridArea: 'estado',
    justifySelf: 'center',
    '@media (max-width: 767px)': {
      justifySelf: 'start',
    },
  },
  total: {
    gridArea: 'total',
    justifySelf: 'end',
  },
  number: {
    fontWeight: tokens.fontWeightSemibold,
    color: tokens.colorBrandForeground1,
    // En el móvil, el enlace al pedido ocupa 44 px de alto para el dedo sin cambiar cómo se ve ni dónde queda
    '@media (max-width: 767px)': {
      display: 'inline-block',
      paddingTop: '12px',
      paddingBottom: '12px',
      marginTop: '-12px',
      marginBottom: '-12px',
    },
  },
  muted: {
    color: tokens.colorNeutralForeground3,
  },
})

// Historial de pedidos del cliente en sesión (HU11), del más reciente al más antiguo (así llega del backend).
// Cada pedido lleva a su detalle, con los productos y el estado del envío.
export default function OrdersPage() {
  const pageStyles = usePageStyles()
  const styles = useStyles()
  const estadoStyles = useOrderStatusStyles()
  const fetcher = useCallback(() => getOrders(), [])
  const { data: pedidos, failed, retry } = useApiQuery(fetcher)
  const [page, setPage] = useState(1)
  const totalPages = pedidos ? Math.ceil(pedidos.length / PAGE_SIZE) : 0
  const currentPage = Math.min(page, Math.max(totalPages, 1))
  const pedidosPagina = pedidos?.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE) ?? []

  return (
    <main className={pageStyles.page}>
      <div className={pageStyles.heading}>
        <div className={pageStyles.titleBlock}>
          <Title1 as="h1" className={pageStyles.title}>
            Mis pedidos
          </Title1>
          <Text className={pageStyles.subtitle}>Consulta tus compras y en qué punto está cada envío.</Text>
        </div>
        <LinkButton to={PATHS.PRODUCTS} appearance="primary">
          Seguir comprando
        </LinkButton>
      </div>
      {failed && (
        <MessageBar intent="error">
          <MessageBarBody>No se han podido cargar tus pedidos. Inténtalo de nuevo.</MessageBarBody>
          <MessageBarActions>
            <Button onClick={retry}>Reintentar</Button>
          </MessageBarActions>
        </MessageBar>
      )}
      {!pedidos && !failed && <Spinner label="Cargando pedidos…" className={pageStyles.loading} />}
      {pedidos?.length === 0 && (
        <EmptyState
          icon={<Receipt24Regular />}
          title="Aún no has hecho ningún pedido"
          description="Cuando compres algo, lo verás aquí con el estado de su envío."
        >
          <LinkButton to={PATHS.PRODUCTS} appearance="primary">
            Ver los productos
          </LinkButton>
        </EmptyState>
      )}
      {pedidos?.length > 0 && (
        <ul aria-label="Tus pedidos" className={styles.list}>
          {pedidosPagina.map((pedido) => (
            <li key={pedido.id}>
              <Card className={mergeClasses(styles.order, estadoStyles.franjaTarjeta(pedido.estado))}>
                <div className={styles.orderText}>
                  <Link to={getOrderDetailPath(pedido.id)} className={styles.number}>
                    {pedido.numeroPedido}
                  </Link>
                  <Text className={styles.muted}>
                    {formatDate(pedido.createdAt)} · {pedido.vendedor.nombreComercial}
                  </Text>
                </div>
                <Badge
                  appearance="tint"
                  size="extra-large"
                  className={mergeClasses(styles.estado, estadoStyles.badge(pedido.estado, { destacado: true }))}
                >
                  {etiquetaDeEstado(pedido.estado)}
                </Badge>
                <Text weight="semibold" className={styles.total}>
                  {formatPrice(pedido.total)}
                </Text>
              </Card>
            </li>
          ))}
        </ul>
      )}
      {pedidos?.length > 0 && (
        <Pagination
          page={currentPage}
          totalPages={totalPages}
          totalItems={pedidos.length}
          pageSize={PAGE_SIZE}
          itemLabel="pedidos"
          onPageChange={setPage}
        />
      )}
    </main>
  )
}
