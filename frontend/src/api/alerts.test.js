import { describe, it, expect } from 'vitest'
import { http, HttpResponse } from 'msw'
import { server } from '../mocks/server'
import { completarPaginacion, deleteAlert, getAlerts, markAlertAsRead, markAllAlertsAsRead } from './alerts'

describe('getAlerts', () => {
  it('HU529-CP25: pide GET /api/customer/alerts y devuelve el mensaje y las alertas del cliente', async () => {
    const alerta = {
      id: 'a-1',
      tipo: 'BAJADA_PRECIO',
      fecha: '2026-11-26T10:00:00Z',
      leida: false,
      producto: { id: 'p-1', nombre: 'Teclado', precioAnterior: 50, precioNuevo: 40 },
    }
    const peticion = {}
    server.use(
      http.get('/api/customer/alerts', ({ request }) => {
        peticion.metodo = request.method
        return HttpResponse.json({ mensaje: 'Alertas consultadas correctamente', alertas: [alerta] })
      }),
    )

    const respuesta = await getAlerts()

    expect(peticion.metodo).toBe('GET')
    expect(respuesta).toEqual({ mensaje: 'Alertas consultadas correctamente', alertas: [alerta] })
  })

  it('HU529-CP25: un 403 llega como error con su estado y su código', async () => {
    server.use(
      http.get('/api/customer/alerts', () => HttpResponse.json({ code: 'ACCESS_DENIED' }, { status: 403 })),
    )

    await expect(getAlerts()).rejects.toMatchObject({ status: 403, code: 'ACCESS_DENIED' })
  })

  // Paginación de las alertas, por si un cliente acumula muchas (sin HU: mejora técnica)
  it('paginación de alertas: pide la página y el tamaño indicados, y por defecto la primera de 10', async () => {
    const pedidas = []
    server.use(
      http.get('/api/customer/alerts', ({ request }) => {
        const { searchParams } = new URL(request.url)
        pedidas.push(`${searchParams.get('page')}/${searchParams.get('size')}`)
        return HttpResponse.json({ mensaje: 'No tienes alertas', alertas: [] })
      }),
    )

    await getAlerts({ page: 3, size: 20 })
    await getAlerts()

    expect(pedidas).toEqual(['3/20', '1/10'])
  })
})

describe('completarPaginacion', () => {
  const nueva = { id: 'a-2', leida: false }
  const leida = { id: 'a-1', leida: true }

  it('paginación de alertas: una respuesta paginada se deja igual', () => {
    const respuesta = { mensaje: 'ok', alertas: [nueva], page: 2, size: 1, totalItems: 5, totalPages: 5, sinLeer: 3 }

    expect(completarPaginacion(respuesta)).toBe(respuesta)
  })

  it('paginación de alertas: una respuesta sin datos de paginación (backend anterior) se completa como una sola página', () => {
    expect(completarPaginacion({ mensaje: 'ok', alertas: [nueva, leida] })).toEqual({
      mensaje: 'ok',
      alertas: [nueva, leida],
      page: 1,
      size: 2,
      totalItems: 2,
      totalPages: 1,
      sinLeer: 1,
    })
    expect(completarPaginacion({ mensaje: 'No tienes alertas', alertas: [] })).toMatchObject({
      totalItems: 0,
      totalPages: 0,
      sinLeer: 0,
    })
  })
})

// PENDIENTE DE CONFIRMAR CON EL EQUIPO: caso HU531-CP07, propuesto.
describe('markAlertAsRead', () => {
  it('HU531-CP07: pide PATCH /api/customer/alerts/{id}/read y devuelve el mensaje y la alerta ya leída', async () => {
    const alerta = {
      id: 'a-1',
      tipo: 'DISPONIBILIDAD',
      fecha: '2026-11-26T10:00:00Z',
      leida: true,
      producto: { id: 'p-1', nombre: 'Teclado', precioAnterior: null, precioNuevo: null },
    }
    const peticion = {}
    server.use(
      http.patch('/api/customer/alerts/:id/read', ({ request, params }) => {
        peticion.metodo = request.method
        peticion.id = params.id
        return HttpResponse.json({ mensaje: 'Alerta marcada como leída', alerta })
      }),
    )

    const respuesta = await markAlertAsRead('a-1')

    expect(peticion).toEqual({ metodo: 'PATCH', id: 'a-1' })
    expect(respuesta).toEqual({ mensaje: 'Alerta marcada como leída', alerta })
  })

  it('HU531-CP07: un 404 llega como error con su estado y el código ALERT_NOT_FOUND', async () => {
    server.use(
      http.patch('/api/customer/alerts/:id/read', () =>
        HttpResponse.json({ mensaje: 'La alerta no existe', code: 'ALERT_NOT_FOUND' }, { status: 404 }),
      ),
    )

    await expect(markAlertAsRead('a-9')).rejects.toMatchObject({ status: 404, code: 'ALERT_NOT_FOUND' })
  })
})

// PENDIENTE DE CONFIRMAR CON EL EQUIPO: caso HU532-CP06, propuesto.
describe('deleteAlert', () => {
  it('HU532-CP06: pide DELETE /api/customer/alerts/{id} y devuelve el mensaje de éxito', async () => {
    const peticion = {}
    server.use(
      http.delete('/api/customer/alerts/:id', ({ request, params }) => {
        peticion.metodo = request.method
        peticion.id = params.id
        return HttpResponse.json({ mensaje: 'Alerta eliminada' })
      }),
    )

    const respuesta = await deleteAlert('a-1')

    expect(peticion).toEqual({ metodo: 'DELETE', id: 'a-1' })
    expect(respuesta).toEqual({ mensaje: 'Alerta eliminada' })
  })

  it('HU532-CP06: un 404 llega como error con su estado y el código ALERT_NOT_FOUND', async () => {
    server.use(
      http.delete('/api/customer/alerts/:id', () =>
        HttpResponse.json({ mensaje: 'La alerta no existe', code: 'ALERT_NOT_FOUND' }, { status: 404 }),
      ),
    )

    await expect(deleteAlert('a-9')).rejects.toMatchObject({ status: 404, code: 'ALERT_NOT_FOUND' })
  })
})

// Marcar todas como leídas desde la campanita o «Mis alertas» (AB#530). PENDIENTE DE CONFIRMAR CON EL EQUIPO: caso
// HU530-CP28, propuesto.
describe('markAllAlertsAsRead', () => {
  it('HU530-CP28: pide PATCH /api/customer/alerts/read y devuelve el mensaje y cuántas ha marcado', async () => {
    const peticion = {}
    server.use(
      http.patch('/api/customer/alerts/read', ({ request }) => {
        peticion.metodo = request.method
        return HttpResponse.json({ mensaje: 'Alertas marcadas como leídas', marcadas: 2 })
      }),
    )

    const respuesta = await markAllAlertsAsRead()

    expect(peticion.metodo).toBe('PATCH')
    expect(respuesta).toEqual({ mensaje: 'Alertas marcadas como leídas', marcadas: 2 })
  })

  it('HU530-CP28: un 403 llega como error con su estado y su código', async () => {
    server.use(
      http.patch('/api/customer/alerts/read', () => HttpResponse.json({ code: 'ACCESS_DENIED' }, { status: 403 })),
    )

    await expect(markAllAlertsAsRead()).rejects.toMatchObject({ status: 403, code: 'ACCESS_DENIED' })
  })
})
