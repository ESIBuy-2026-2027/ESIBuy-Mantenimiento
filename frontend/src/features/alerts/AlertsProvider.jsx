
import PropTypes from 'prop-types'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { getAlerts } from '../../api/alerts'
import { ROLES } from '../../auth/roles'
import { useAuth } from '../../auth/useAuth'
import { AlertsContext } from './AlertsContext'

// Actualiza las alertas almacenadas aplicando el estado de lectura indicado.
function actualizarLectura(anterior, debeMarcarse) {
  return {
    ...anterior,
    alertas: anterior.alertas.map((alerta) =>
      debeMarcarse(alerta) ? { ...alerta, leida: true } : alerta,
    ),
  }
}

// Marca una alerta concreta como leída.
function marcarAlerta(anterior, id) {
  return actualizarLectura(anterior, (alerta) => alerta.id === id)
}

// Marca todas las alertas como leídas.
function marcarTodasLasAlertas(anterior) {
  return actualizarLectura(anterior, () => true)
}

// Oculta una alerta de la colección de identificadores.
function ocultarAlerta(anteriores, id) {
  return new Set([...anteriores, id])
}

// Devuelve una alerta a la colección de identificadores visibles.
function mostrarAlerta(anteriores, id) {
  const siguientes = new Set(anteriores)
  siguientes.delete(id)
  return siguientes
}

// Las alertas del cliente en sesión (AB#529), para el indicador de la cabecera y el aviso al iniciar sesión.
// Se piden una vez al empezar la sesión; `recargar` las vuelve a pedir.
// Si no se pueden cargar, no se muestra ningún indicador: la página «Mis alertas» ya avisa del error.
// Los demás roles no tienen alertas.
// `ocultar` deja fuera una alerta que el cliente acaba de eliminar y aún puede deshacer (AB#532), para que
// el contador y la campanita se actualicen al momento; `mostrar` la devuelve si lo deshace o si no se ha podido eliminar.
export default function AlertsProvider({ children }) {
  const { user } = useAuth()
  const clientId = user?.rol === ROLES.CLIENTE ? user.id : null

  // Ligadas al cliente al que pertenecen: si cambia la sesión, no se enseñan las del anterior.
  const [stored, setStored] = useState({ clientId: null, alertas: [] })
  const [attempt, setAttempt] = useState(0)
  const [ocultas, setOcultas] = useState(() => new Set())

  // Carga las alertas del cliente cuando comienza la sesión o se solicita una recarga.
  useEffect(() => {
    if (!clientId) return undefined

    let cancelled = false

    getAlerts()
      .then((respuesta) => {
        if (!cancelled) {
          setStored({ clientId, alertas: respuesta.alertas })
        }
      })
      .catch(() => {
        if (!cancelled) {
          setStored({ clientId, alertas: [] })
        }
      })

    return () => {
      cancelled = true
    }
  }, [clientId, attempt])

  // Operaciones sobre las alertas almacenadas.
  const marcarLeida = useCallback((id) => {
    setStored((anterior) => marcarAlerta(anterior, id))
  }, [])

  const marcarTodasLeidas = useCallback(() => {
    setStored(marcarTodasLasAlertas)
  }, [])

  const recargar = useCallback(() => {
    setAttempt((valor) => valor + 1)
  }, [])

  const ocultar = useCallback((id) => {
    setOcultas((anteriores) => ocultarAlerta(anteriores, id))
  }, [])

  const mostrar = useCallback((id) => {
    setOcultas((anteriores) => mostrarAlerta(anteriores, id))
  }, [])

  // Solo se exponen las alertas correspondientes al cliente de la sesión actual.
  const suyas =
    clientId && stored.clientId === clientId
      ? stored.alertas
      : []

  const alertas = useMemo(
    () => suyas.filter((alerta) => !ocultas.has(alerta.id)),
    [suyas, ocultas],
  )

  const sinLeer = useMemo(
    () => alertas.filter((alerta) => !alerta.leida).length,
    [alertas],
  )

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
