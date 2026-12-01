
import PropTypes from 'prop-types'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { completarPaginacion, getAlerts } from '../../api/alerts'
import { ROLES } from '../../auth/roles'
import { useAuth } from '../../auth/useAuth'
import { AlertsContext } from './AlertsContext'

const SIN_ALERTAS = { clientId: null, alertas: [], sinLeer: 0, carga: 0 }

// Marca una alerta como leída. Si era nueva, el contador baja al momento, aunque no esté entre las cargadas (p. ej. una
// de otra página de «Mis alertas»); la siguiente carga trae el número real.
function marcarAlerta(anterior, alerta) {
  return {
    ...anterior,
    alertas: anterior.alertas.map((candidata) =>
      candidata.id === alerta.id ? { ...candidata, leida: true } : candidata,
    ),
    sinLeer: alerta.leida ? anterior.sinLeer : Math.max(0, anterior.sinLeer - 1),
  }
}

// Marca todas las alertas como leídas.
function marcarTodasLasAlertas(anterior) {
  return {
    ...anterior,
    alertas: anterior.alertas.map((alerta) => ({ ...alerta, leida: true })),
    sinLeer: 0,
  }
}

// Oculta una alerta. Guarda si era nueva y en qué carga se ocultó: solo se descuenta del contador de esa carga, porque
// la siguiente ya viene del servidor sin ella si se ha llegado a eliminar.
function ocultarAlerta(anteriores, alerta, carga) {
  const siguientes = new Map(anteriores)
  siguientes.set(alerta.id, { nueva: !alerta.leida, carga })
  return siguientes
}

// Devuelve una alerta a las visibles.
function mostrarAlerta(anteriores, id) {
  const siguientes = new Map(anteriores)
  siguientes.delete(id)
  return siguientes
}

// Las alertas del cliente en sesión (AB#529), para el indicador de la cabecera, la campanita y el aviso al iniciar
// sesión. Se pide la primera página (las más recientes) al empezar la sesión; `recargar` la vuelve a pedir. El número
// de sin leer (`sinLeer`) es el de todas las páginas, que da el backend.
// Si no se pueden cargar, no se muestra ningún indicador: la página «Mis alertas» ya avisa del error.
// Los demás roles no tienen alertas.
// `ocultar` deja fuera una alerta que el cliente acaba de eliminar y aún puede deshacer (AB#532), para que
// el contador y la campanita se actualicen al momento; `mostrar` la devuelve si lo deshace o si no se ha podido eliminar.
export default function AlertsProvider({ children }) {
  const { user } = useAuth()
  const clientId = user?.rol === ROLES.CLIENTE ? user.id : null

  // Ligadas al cliente al que pertenecen: si cambia la sesión, no se enseñan las del anterior. `carga` cuenta las
  // respuestas recibidas.
  const [stored, setStored] = useState(SIN_ALERTAS)
  const [attempt, setAttempt] = useState(0)
  const [ocultas, setOcultas] = useState(() => new Map())

  // Carga las alertas del cliente cuando comienza la sesión o se solicita una recarga.
  useEffect(() => {
    if (!clientId) return undefined

    let cancelled = false

    const guardar = (alertas, sinLeer) =>
      setStored((anterior) => ({ clientId, alertas, sinLeer, carga: anterior.carga + 1 }))

    getAlerts()
      .then((respuesta) => {
        if (!cancelled) {
          const pagina = completarPaginacion(respuesta)
          guardar(pagina.alertas, pagina.sinLeer)
        }
      })
      .catch(() => {
        if (!cancelled) guardar([], 0)
      })

    return () => {
      cancelled = true
    }
  }, [clientId, attempt])

  // Operaciones sobre las alertas almacenadas.
  const marcarLeida = useCallback((alerta) => {
    setStored((anterior) => marcarAlerta(anterior, alerta))
  }, [])

  const marcarTodasLeidas = useCallback(() => {
    setStored(marcarTodasLasAlertas)
  }, [])

  const recargar = useCallback(() => {
    setAttempt((valor) => valor + 1)
  }, [])

  const ocultar = useCallback(
    (alerta) => {
      setOcultas((anteriores) => ocultarAlerta(anteriores, alerta, stored.carga))
    },
    [stored.carga],
  )

  const mostrar = useCallback((id) => {
    setOcultas((anteriores) => mostrarAlerta(anteriores, id))
  }, [])

  // Solo se exponen las alertas correspondientes al cliente de la sesión actual.
  const suyas = clientId && stored.clientId === clientId ? stored : SIN_ALERTAS

  const alertas = useMemo(
    () => suyas.alertas.filter((alerta) => !ocultas.has(alerta.id)),
    [suyas.alertas, ocultas],
  )

  const sinLeer = useMemo(() => {
    const nuevasOcultas = [...ocultas.values()].filter(
      (oculta) => oculta.nueva && oculta.carga === suyas.carga,
    ).length
    return Math.max(0, suyas.sinLeer - nuevasOcultas)
  }, [suyas.sinLeer, suyas.carga, ocultas])

  const value = useMemo(
    () => ({
      alertas,
      sinLeer,
      marcarLeida,
      marcarTodasLeidas,
      recargar,
      ocultar,
      mostrar,
    }),
    [
      alertas,
      sinLeer,
      marcarLeida,
      marcarTodasLeidas,
      recargar,
      ocultar,
      mostrar,
    ],
  )

  return (
    <AlertsContext.Provider value={value}>
      {children}
    </AlertsContext.Provider>
  )
}

AlertsProvider.propTypes = {
  children: PropTypes.node.isRequired,
}
