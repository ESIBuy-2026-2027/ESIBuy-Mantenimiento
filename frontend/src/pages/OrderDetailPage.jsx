
import { useCallback, useState } from 'react'
import PropTypes from 'prop-types'
import {
  Badge,
  Button,
  Card,
  MessageBar,
  MessageBarActions,
  MessageBarBody,
  Spinner,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHeaderCell,
  TableRow,
  Text,
  Title1,
  Title3,
  makeStyles,
  tokens,
} from '@fluentui/react-components'
import { useParams } from 'react-router-dom'
import { getOrder } from '../api/orders'
import LinkButton from '../components/LinkButton'
import { usePageStyles } from '../components/pageStyles'
import { resumenDeDireccion } from '../features/addresses/direccionPropType'
import CancelOrderDialog from '../features/orders/CancelOrderDialog'
import ShipmentTrackingSection from '../features/orders/ShipmentTrackingSection'
import { CANCELADO, esCancelable, etiquetaDeEstado } from '../features/orders/orderStatus'
import { useOrderStatusStyles } from '../features/orders/orderStatusStyles'
import { useApiQuery } from '../hooks/useApiQuery'
import { getProductReviewPath, PATHS } from '../routes/paths'
import { formatDate, formatPrice } from '../utils/format'

const useStyles = makeStyles({
  section: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalM,
  },
  sectionTitle: {
    margin: 0,
  },
  number: {
    textAlign: 'right',
  },
  muted: {
    color: tokens.colorNeutralForeground3,
  },
  headingActions: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: tokens.spacingHorizontalM,
  },
})

function DetalleDelPedido({ pedido, onCancelar, onEntregado, onDesactualizado }) {
  const pageStyles = usePageStyles()
  const styles = useStyles()
  const estadoStyles = useOrderStatusStyles()

  return (
    <>
      <div className={pageStyles.heading}>
        <div className={pageStyles.titleBlock}>
          <Title1 as="h1" className={pageStyles.title}>
            Pedido {pedido.numeroPedido}
          </Title1>
          <Text className={pageStyles.subtitle}>
            {formatDate(pedido.createdAt)} · {pedido.vendedor.nombreComercial}
          </Text>
        </div>

        <div className={styles.headingActions}>
          <Badge appearance="tint" size="large" className={estadoStyles.badge(pedido.estado)}>
            {etiquetaDeEstado(pedido.estado)}
          </Badge>

          {esCancelable(pedido.estado) && (
            <Button appearance="secondary" onClick={onCancelar}>
              Cancelar pedido
            </Button>
          )}
        </div>
      </div>

      {pedido.estado === CANCELADO ? (
        <Card className={styles.section}>
          <Title3 as="h2" className={styles.sectionTitle}>
            Estado del envío
          </Title3>
          <MessageBar intent="warning">
            <MessageBarBody>Este pedido está cancelado: no se enviará.</MessageBarBody>
          </MessageBar>
        </Card>
      ) : (
        <ShipmentTrackingSection
          pedido={pedido}
          onDelivered={onEntregado}
          onStale={onDesactualizado}
        />
      )}

      <Card className={styles.section}>
        <Title3 as="h2" className={styles.sectionTitle}>
          Productos
        </Title3>

        <Table aria-label="Productos del pedido">
          <TableHeader>
            <TableRow>
              <TableHeaderCell>Producto</TableHeaderCell>
              <TableHeaderCell className={styles.number}>Cantidad</TableHeaderCell>
              <TableHeaderCell className={styles.number}>Precio unitario</TableHeaderCell>
              <TableHeaderCell className={styles.number}>Subtotal</TableHeaderCell>
              {pedido.estado === 'ENTREGADO' && <TableHeaderCell>Valoración</TableHeaderCell>}
            </TableRow>
          </TableHeader>

          <TableBody>
            {pedido.lineas.map((linea) => (
              <TableRow key={linea.productoId}>
                <TableCell>{linea.nombre}</TableCell>
                <TableCell className={styles.number}>{linea.cantidad}</TableCell>
                <TableCell className={styles.number}>{formatPrice(linea.precioUnitario)}</TableCell>
                <TableCell className={styles.number}>{formatPrice(linea.subtotal)}</TableCell>
                {pedido.estado === 'ENTREGADO' && (
                  <TableCell>
                    <LinkButton
                      to={getProductReviewPath(linea.productoId)}
                      appearance="secondary"
                      size="small"
                      aria-label={`Valorar ${linea.nombre}`}
                    >
                      Valorar
                    </LinkButton>
                  </TableCell>
                )}
              </TableRow>
            ))}

            <TableRow>
              <TableCell>
                <Text weight="semibold">Total</Text>
              </TableCell>
              <TableCell />
              <TableCell />
              <TableCell className={styles.number}>
                <Text weight="semibold">{formatPrice(pedido.total)}</Text>
              </TableCell>
              {pedido.estado === 'ENTREGADO' && <TableCell />}
            </TableRow>
          </TableBody>
        </Table>
      </Card>

      <section aria-label="Dirección de envío">
        <Card className={styles.section}>
          <Title3 as="h2" className={styles.sectionTitle}>
            Dirección de envío
          </Title3>
          <Text weight="semibold">{pedido.direccionEnvio.destinatario}</Text>
          <Text>{resumenDeDireccion(pedido.direccionEnvio)}</Text>
          <Text className={styles.muted}>{pedido.direccionEnvio.telefono}</Text>
        </Card>
      </section>
    </>
  )
}

DetalleDelPedido.propTypes = {
  onCancelar: PropTypes.func.isRequired,
  onEntregado: PropTypes.func.isRequired,
  onDesactualizado: PropTypes.func.isRequired,
  pedido: PropTypes.shape({
    id: PropTypes.string.isRequired,
    numeroPedido: PropTypes.string.isRequired,
    createdAt: PropTypes.string.isRequired,
    vendedor: PropTypes.shape({
      nombreComercial: PropTypes.string.isRequired,
    }).isRequired,
    estado: PropTypes.string.isRequired,
    total: PropTypes.number.isRequired,
    lineas: PropTypes.arrayOf(
      PropTypes.shape({
        productoId: PropTypes.string.isRequired,
        nombre: PropTypes.string.isRequired,
        cantidad: PropTypes.number.isRequired,
        precioUnitario: PropTypes.number.isRequired,
        subtotal: PropTypes.number.isRequired,
      }),
    ).isRequired,
    direccionEnvio: PropTypes.shape({
      destinatario: PropTypes.string.isRequired,
      telefono: PropTypes.string,
    }).isRequired,
  }).isRequired,
}

// Detalle de un pedido del cliente (HU11): productos, seguimiento del envío y dirección.
// El backend responde 400 ORDER_NOT_FOUND si el pedido no existe o es de otro cliente.
export default function OrderDetailPage() {
  const pageStyles = usePageStyles()
  const { id } = useParams()
  const fetcher = useCallback(() => getOrder(id), [id])
  const { data: cargado, error, failed, retry } = useApiQuery(fetcher)

  const [confirmando, setConfirmando] = useState(false)
  const [pedidoActualizado, setPedidoActualizado] = useState(null)
  const [aviso, setAviso] = useState(null)

  const pedido = pedidoActualizado ?? cargado

  const alCancelar = (pedidoCancelado) => {
    setConfirmando(false)
    setPedidoActualizado(pedidoCancelado)
    setAviso({ intent: 'success', texto: 'Pedido cancelado.' })
  }

  const alNoPoderCancelar = () => {
    setConfirmando(false)
    setAviso({
      intent: 'warning',
      texto: 'Este pedido ya no se puede cancelar: ya se ha enviado.',
    })
    retry()
  }

  const alEntregar = () => {
    if (pedido) {
      setPedidoActualizado({ ...pedido, estado: 'ENTREGADO' })
    }
  }

  const alDesactualizar = () => {
    retry()
  }

  const noEncontrado = error?.code === 'ORDER_NOT_FOUND'

  return (
    <main className={pageStyles.page}>
      {aviso && (
        <MessageBar intent={aviso.intent}>
          <MessageBarBody>{aviso.texto}</MessageBarBody>
        </MessageBar>
      )}

      {noEncontrado && (
        <MessageBar intent="warning">
          <MessageBarBody>Pedido no encontrado.</MessageBarBody>
        </MessageBar>
      )}

      {failed && !noEncontrado && (
        <MessageBar intent="error">
          <MessageBarBody>
            No se ha podido cargar el pedido. Inténtalo de nuevo.
          </MessageBarBody>
          <MessageBarActions>
            <Button onClick={retry}>Reintentar</Button>
          </MessageBarActions>
        </MessageBar>
      )}

      {!pedido && !failed && (
        <Spinner label="Cargando pedido…" className={pageStyles.loading} />
      )}

      {pedido && (
        <DetalleDelPedido
          pedido={pedido}
          onCancelar={() => setConfirmando(true)}
          onEntregado={alEntregar}
          onDesactualizado={alDesactualizar}
        />
      )}

      {pedido && confirmando && (
        <CancelOrderDialog
          pedido={pedido}
          onClose={() => setConfirmando(false)}
          onCancelled={alCancelar}
          onNotCancellable={alNoPoderCancelar}
        />
      )}

      <div>
        <LinkButton to={PATHS.ORDERS} appearance="secondary">
          Volver a mis pedidos
        </LinkButton>
      </div>
    </main>
  )
}
