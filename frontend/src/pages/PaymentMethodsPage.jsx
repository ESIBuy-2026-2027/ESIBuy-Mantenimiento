import PropTypes from 'prop-types'
import { useCallback, useState } from 'react'
import {
  Badge,
  Button,
  Card,
  MessageBar,
  MessageBarActions,
  MessageBarBody,
  Text,
  Title1,
  Title3,
  makeStyles,
  mergeClasses,
  tokens,
} from '@fluentui/react-components'
import { Add20Regular, Delete20Regular, Edit20Regular, Payment24Regular } from '@fluentui/react-icons'
import { getPaymentMethods, setDefaultPaymentMethod } from '../api/paymentMethods'
import EmptyState from '../components/EmptyState'
import { usePageStyles } from '../components/pageStyles'
import AddPaymentMethodPanel from '../features/paymentMethods/AddPaymentMethodPanel'
import DeletePaymentMethodDialog from '../features/paymentMethods/DeletePaymentMethodDialog'
import { TIPOS_DE_METODO } from '../features/paymentMethods/tiposDeMetodo'
import { useApiQuery } from '../hooks/useApiQuery'
import LinkButton from '../components/LinkButton'
import { PATHS } from '../routes/paths'

// Como el backend: un cliente tiene como máximo 5 métodos de pago (HU6)
const MAXIMO_METODOS = 5

const useStyles = makeStyles({
  embeddedPage: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalM,
    width: '100%',
    minWidth: 0,
  },
  heading: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'stretch',
    justifyContent: 'space-between',
    minHeight: '126px',
  },
  list: {
    listStyle: 'none',
    margin: 0,
    padding: 0,
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalM,
  },
  // En pantallas estrechas los botones bajan a una segunda línea en lugar de apretar el tipo y la máscara
  method: {
    display: 'flex',
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: tokens.spacingHorizontalL,
    minHeight: '148px',
    padding: tokens.spacingHorizontalM,
    boxSizing: 'border-box',
  },
  icon: {
    flexShrink: 0,
    color: tokens.colorBrandForeground1,
  },
  methodText: {
    display: 'flex',
    flexDirection: 'column',
    flexGrow: 1,
    minWidth: 0,
    minHeight: '80px',
    height: '80px',
    justifyContent: 'center',
  },
  methodActions: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: tokens.spacingHorizontalS,
    flexBasis: '100%',
    width: '100%',
    marginLeft: 'auto',
    paddingTop: tokens.spacingVerticalXS,
    borderTop: `1px solid ${tokens.colorNeutralStroke2}`,
  },
  action: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-end',
    gap: tokens.spacingVerticalXS,
    minHeight: '40px',
  },
  embeddedAction: {
    alignItems: 'stretch',
    width: '100%',
  },
  addButton: {
    minHeight: '40px',
    minWidth: '170px',
    // Con sesión de cliente, en el móvil, 44 px de alto para el dedo (data-zona-cliente lo pone AppLayout)
    '@media (max-width: 767px)': {
      ':global(html[data-zona-cliente])': { minHeight: '44px' },
    },
  },
  embeddedAddButton: {
    width: '100%',
  },
  seeAll: {
    alignSelf: 'flex-start',
  },
  limit: {
    color: tokens.colorNeutralForeground3,
  },
  mask: {
    whiteSpace: 'nowrap',
    fontFamily: tokens.fontFamilyMonospace,
    color: tokens.colorNeutralForeground3,
  },
})

// Métodos de pago del cliente en sesión (HU6): solo se muestran con su máscara.
export default function PaymentMethodsPage({ embedded = false }) {
  const pageStyles = usePageStyles()
  const styles = useStyles()
  const fetcher = useCallback(() => getPaymentMethods(), [])
  const { data: metodos, failed, retry } = useApiQuery(fetcher)

  const [aviso, setAviso] = useState(null)
  const [anadiendo, setAnadiendo] = useState(false)
  const [aEliminar, setAEliminar] = useState(null)
  const [aEditar, setAEditar] = useState(null)
  const limiteAlcanzado = (metodos?.length ?? 0) >= MAXIMO_METODOS
  const metodosVisibles = embedded ? (metodos ?? []).slice(0, 3) : metodos

  const abrirPanel = () => {
    setAviso(null)
    setAEditar(null)
    setAnadiendo(true)
  }

  const alGuardar = () => {
    setAnadiendo(false)
    setAviso({ intent: 'success', texto: 'Método de pago añadido.' })
    retry()
  }

  const alEliminar = () => {
    setAEliminar(null)
    setAviso({ intent: 'success', texto: 'Método de pago eliminado.' })
    retry()
  }

  const alActualizar = () => {
    setAEditar(null)
    setAviso({ intent: 'success', texto: 'Método de pago actualizado.' })
    retry()
  }

  // Tras el cambio se vuelve a pedir la lista: el backend desmarca el anterior. Si el método ya no existe (p. ej.
  // se eliminó desde otra pestaña), se avisa y la lista recargada ya no lo muestra.
  const marcarPredeterminado = async (id) => {
    setAviso(null)
    try {
      await setDefaultPaymentMethod(id)
    } catch {
      setAviso({ intent: 'warning', texto: 'Ese método de pago ya no existe. Hemos actualizado la lista.' })
    }
    retry()
  }

  const Root = embedded ? 'section' : 'main'
  const SectionTitle = embedded ? Title3 : Title1

  return (
    <Root className={embedded ? styles.embeddedPage : pageStyles.page} aria-label={embedded ? 'Métodos de pago' : undefined}>
      <div className={mergeClasses(pageStyles.heading, embedded && styles.heading)}>
        <div className={pageStyles.titleBlock}>
          <SectionTitle as={embedded ? 'h2' : 'h1'} className={pageStyles.title}>
            Métodos de pago
          </SectionTitle>
          <Text className={pageStyles.subtitle}>Gestiona las tarjetas y cuentas con las que pagas tus compras.</Text>
        </div>
        <div className={mergeClasses(styles.action, embedded && styles.embeddedAction)}>
            <Button className={mergeClasses(styles.addButton, embedded && styles.embeddedAddButton)} appearance="primary" icon={<Add20Regular />} disabled={limiteAlcanzado} onClick={abrirPanel}>
              Añadir método de pago
            </Button>
            {limiteAlcanzado && (
              <Text size={200} className={styles.limit}>
                Has alcanzado el máximo de {MAXIMO_METODOS} métodos de pago.
              </Text>
            )}
        </div>
      </div>
      {failed && (
        <MessageBar intent="error">
          <MessageBarBody>No se han podido cargar tus métodos de pago. Inténtalo de nuevo.</MessageBarBody>
          <MessageBarActions>
            <Button onClick={retry}>Reintentar</Button>
          </MessageBarActions>
        </MessageBar>
      )}
      {aviso && (
        <MessageBar intent={aviso.intent}>
          <MessageBarBody>{aviso.texto}</MessageBarBody>
        </MessageBar>
      )}
      {anadiendo && <AddPaymentMethodPanel onSaved={alGuardar} onCancel={() => setAnadiendo(false)} />}
      {aEditar && (
        <AddPaymentMethodPanel
          key={aEditar.id}
          metodo={aEditar}
          onSaved={alActualizar}
          onCancel={() => setAEditar(null)}
        />
      )}
      {metodos?.length === 0 && (
        <EmptyState
          icon={<Payment24Regular />}
          title="Aún no tienes métodos de pago"
          description="Añade una tarjeta, una cuenta de PayPal o tu teléfono de Bizum para pagar tus compras."
        />
      )}
      {metodos?.length > 0 && (
        <ul aria-label="Tus métodos de pago" className={styles.list}>
          {metodosVisibles.map((metodo) => {
            const { etiqueta, Icono } = TIPOS_DE_METODO[metodo.tipo]
            return (
              <li key={metodo.id}>
                <Card className={styles.method}>
                  <Icono className={styles.icon} aria-hidden />
                  <div className={styles.methodText}>
                    <Text weight="semibold">{etiqueta}</Text>
                    <Text className={styles.mask}>{metodo.mascara}</Text>
                  </div>
                  <div className={styles.methodActions}>
                    {metodo.predeterminado ? (
                      <Badge appearance="tint" color="brand">
                        Predeterminado
                      </Badge>
                    ) : (
                      <Button appearance="subtle" onClick={() => marcarPredeterminado(metodo.id)}>
                        Marcar como predeterminado
                      </Button>
                    )}
                    <Button appearance="subtle" icon={<Edit20Regular />} onClick={() => { setAnadiendo(false); setAEditar(metodo) }}>
                      Editar
                    </Button>
                    <Button appearance="subtle" icon={<Delete20Regular />} onClick={() => setAEliminar(metodo)}>
                      Eliminar
                    </Button>
                  </div>
                </Card>
              </li>
            )
          })}
        </ul>
      )}
      {embedded && (metodos?.length ?? 0) > 3 && (
        <LinkButton to={PATHS.PAYMENT_METHODS} appearance="subtle" className={styles.seeAll}>
          Ver todos los métodos ({metodos.length})
        </LinkButton>
      )}
      {aEliminar && (
        <DeletePaymentMethodDialog
          metodo={aEliminar}
          metodos={metodos ?? []}
          onClose={() => setAEliminar(null)}
          onDeleted={alEliminar}
        />
      )}
    </Root>
  )
}

PaymentMethodsPage.propTypes = {
  embedded: PropTypes.bool,
}
