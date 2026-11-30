import PropTypes from 'prop-types'
import { useEffect, useMemo, useState } from 'react'
import { getAlerts } from '../../api/alerts'
import { ROLES } from '../../auth/roles'
import { useAuth } from '../../auth/useAuth'
import { AlertsContext } from './AlertsContext'

// Las alertas del cliente en sesión (AB#529), para el indicador de la cabecera y el aviso al iniciar sesión. Se piden
// una vez al empezar la sesión; `recargar` las vuelve a pedir (p. ej. cuando AB#531 las marque como leídas). Si no se
// pueden cargar, no se muestra ningún indicador: la página «Mis alertas» ya avisa del error. Los demás roles no tienen.
// `ocultar` deja fuera una alerta que el cliente acaba de eliminar y aún puede deshacer (AB#532), para que el contador
// y la campanita se actualicen al momento; `mostrar` la devuelve si lo deshace o si no se ha podido eliminar.
export default function AlertsProvider({ children }) {
  const { user } = useAuth()
  const clientId = user?.rol === ROLES.CLIENTE ? user.id : null
  // Ligadas al cliente al que pertenecen: si cambia la sesión, no se enseñan las del anterior
  const [stored, setStored] = useState({ clientId: null, alertas: [] })
  const [attempt, setAttempt] = useState(0)
  const [ocultas, setOcultas] = useState(() => new Set())

  useEffect(() => {
    if (!clientId) return undefined
    let cancelled = false

    getAlerts()
      .then((respuesta) => {
        if (!cancelled) setStored({ clientId, alertas: respuesta.alertas })
      })
      .catch(() => {
        if (!cancelled) setStored({ clientId, alertas: [] })
      })

    return () => {
      cancelled = true
    }
  }, [clientId, attempt])

  const value = useMemo(() => {
    // Cuando el servidor ya ha marcado una (o todas) como leídas desde la campanita (AB#530), se reflejan al momento
    // sin volver a pedir la lista
    const marcarComoLeidas = (debeMarcarse) =>
      setStored((anterior) => ({
        ...anterior,
        alertas: anterior.alertas.map((alerta) => (debeMarcarse(alerta) ? { ...alerta, leida: true } : alerta)),
      }))
    const suyas = clientId && stored.clientId === clientId ? stored.alertas : []
    const alertas = suyas.filter((alerta) => !ocultas.has(alerta.id))
    return {
      alertas,
      sinLeer: alertas.filter((alerta) => !alerta.leida).length,
      marcarLeida: (id) => marcarComoLeidas((alerta) => alerta.id === id),
      marcarTodasLeidas: () => marcarComoLeidas(() => true),
      recargar: () => setAttempt((valor) => valor + 1),
      ocultar: (id) => setOcultas((anteriores) => new Set(anteriores).add(id)),
      mostrar: (id) =>
        setOcultas((anteriores) => {
          const siguientes = new Set(anteriores)
          siguientes.delete(id)
          return siguientes
        }),
    }
  }, [clientId, stored, ocultas])

  return <AlertsContext.Provider value={value}>{children}</AlertsContext.Provider>
}

AlertsProvider.propTypes = {
  children: PropTypes.node.isRequired,
}
