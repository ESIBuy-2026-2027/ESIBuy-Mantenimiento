import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest'
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http, HttpResponse } from 'msw'
import { server } from '../mocks/server'
import { abrirSesionPorApi, renderApp } from '../test/renderApp'
import { simularMovil } from '../test/utils'

// «Mis alertas» del cliente (AB#529) contra el contrato del backend: GET /api/customer/alerts devuelve
// { mensaje, alertas: [{ id, tipo, fecha, leida, producto: { id, nombre, precioAnterior, precioNuevo } }] }, de la más
// reciente a la más antigua. Marcarlas como leídas (y resaltar las no leídas) es de AB#531, al final del archivo.
// PENDIENTE DE CONFIRMAR CON EL EQUIPO: casos HU529-CP26 a CP28, propuestos.

const URL_ALERTAS = '/api/customer/alerts'

const ALERTAS = {
  mensaje: 'Alertas consultadas correctamente',
  alertas: [
    {
      id: 'a-2',
      tipo: 'BAJADA_PRECIO',
      fecha: '2026-11-26T10:00:00Z',
      leida: false,
      producto: {
        id: 'p-1',
        nombre: 'Auriculares inalámbricos',
        imagen: 'https://tienda.test/auriculares.png',
        precioAnterior: 59.9,
        precioNuevo: 53.91,
      },
    },
    {
      id: 'a-1',
      tipo: 'DISPONIBILIDAD',
      fecha: '2026-11-25T18:30:00Z',
      leida: true,
      producto: { id: 'p-3', nombre: 'Ratón ergonómico', imagen: '', precioAnterior: null, precioNuevo: null },
    },
  ],
}

const esperarRuta = (ruta) =>
  waitFor(() => expect(screen.getByTestId('ruta-actual')).toHaveTextContent(new RegExp(`^${ruta}$`)))

async function abrirMisAlertas(respuesta = ALERTAS) {
  server.use(http.get(URL_ALERTAS, () => HttpResponse.json(respuesta)))
  await abrirSesionPorApi('cliente@esibuy.test')
  renderApp('/alerts')
  expect(await screen.findByRole('heading', { level: 1, name: 'Mis alertas' })).toBeInTheDocument()
}

describe('AlertsPage', () => {
  it('HU529-CP26: muestra cada alerta con su tipo, el producto enlazado a su detalle y la fecha, de la más reciente a la más antigua', async () => {
    await abrirMisAlertas()

    const lista = await screen.findByRole('list', { name: 'Tus alertas' })
    const [bajada, disponible] = within(lista).getAllByRole('listitem')
    expect(within(bajada).getByText('¡Bajada de precio!')).toBeInTheDocument()
    expect(within(bajada).getByRole('link', { name: 'Auriculares inalámbricos' })).toHaveAttribute('href', '/products/p-1')
    expect(within(bajada).getByRole('link', { name: 'Ver Auriculares inalámbricos' })).toHaveAttribute('href', '/products/p-1')
    expect(within(disponible).getByText('¡De nuevo en stock!')).toBeInTheDocument()
    expect(within(disponible).getByRole('link', { name: 'Ratón ergonómico' })).toHaveAttribute('href', '/products/p-3')
    expect(within(bajada).getByText(/26\/11\/2026/)).toBeInTheDocument()
  })

  it('HU529-CP26: una bajada de precio muestra el precio nuevo, el anterior tachado, el descuento y lo que se ahorra; una de disponibilidad no muestra precios', async () => {
    await abrirMisAlertas()

    const lista = await screen.findByRole('list', { name: 'Tus alertas' })
    const [bajada, disponible] = within(lista).getAllByRole('listitem')
    expect(within(bajada).getByText(/53,91/)).toBeInTheDocument()
    expect(within(bajada).getByText(/59,90/).closest('del')).not.toBeNull()
    expect(within(bajada).getByText('-10%')).toBeInTheDocument()
    expect(within(bajada).getByText(/Ahorras 5,99/)).toBeInTheDocument()
    expect(within(disponible).queryByText(/€/)).not.toBeInTheDocument()
    expect(within(disponible).getByText('Ya puedes comprarlo otra vez. ¡Que no se te escape!')).toBeInTheDocument()
  })

  it('HU529-CP26: cada alerta muestra la imagen del producto o, si no tiene, un marcador', async () => {
    await abrirMisAlertas()

    const lista = await screen.findByRole('list', { name: 'Tus alertas' })
    const [bajada, disponible] = within(lista).getAllByRole('listitem')
    expect(within(bajada).getByRole('img', { name: 'Auriculares inalámbricos' })).toHaveAttribute(
      'src',
      'https://tienda.test/auriculares.png',
    )
    expect(within(disponible).getByRole('img', { name: 'Sin imagen' })).toBeInTheDocument()
  })

  it('HU529-CP27: sin alertas muestra un estado vacío que lleva a los favoritos', async () => {
    await abrirMisAlertas({ mensaje: 'No tienes alertas', alertas: [] })

    expect(await screen.findByText('No tienes alertas')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ver mis favoritos' })).toHaveAttribute('href', '/favorites')
  })

  it('HU529-CP27: muestra un indicador mientras carga', async () => {
    server.use(
      http.get(URL_ALERTAS, async () => {
        await delay('infinite')
        return HttpResponse.json(ALERTAS)
      }),
    )
    await abrirSesionPorApi('cliente@esibuy.test')
    renderApp('/alerts')

    expect(await screen.findByText('Cargando tus alertas…')).toBeInTheDocument()
  })

  it('HU529-CP27: si falla avisa con un error y «Reintentar» las vuelve a pedir', async () => {
    const user = userEvent.setup()
    let peticiones = 0
    server.use(
      http.get(URL_ALERTAS, () => {
        peticiones += 1
        return peticiones === 1 ? new HttpResponse(null, { status: 500 }) : HttpResponse.json(ALERTAS)
      }),
    )
    await abrirSesionPorApi('cliente@esibuy.test')
    renderApp('/alerts')

    expect(await screen.findByText('No se han podido cargar tus alertas. Inténtalo de nuevo.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Reintentar' }))

    expect(await screen.findByRole('list', { name: 'Tus alertas' })).toBeInTheDocument()
  })


  it('HU529-CP28: sin sesión, Mis alertas lleva a iniciar sesión', async () => {
    renderApp('/alerts')

    await esperarRuta('/login')

    expect(screen.getByTestId('ruta-actual')).toHaveTextContent('/login')
  })

  it('HU529-CP28: un vendedor no tiene alertas de favoritos: va a su página', async () => {
    await abrirSesionPorApi('vendedor@esibuy.test')
    renderApp('/alerts')

    await esperarRuta('/seller/products')

    expect(screen.getByTestId('ruta-actual')).toHaveTextContent('/seller/products')
  })

})

// Lectura de alertas (AB#531): PATCH /api/customer/alerts/{id}/read devuelve { mensaje, alerta } con la alerta leída.
// El servidor simulado guarda el estado, como el real: lo que se marca sigue marcado al volver a pedir la lista.
// PENDIENTE DE CONFIRMAR CON EL EQUIPO: casos HU531-CP08 a CP10, propuestos.
// Desde AB#532 también elimina: DELETE /api/customer/alerts/{id} devuelve { mensaje } y la quita de la lista.
function servidorConEstado() {
  const estado = { alertas: structuredClone(ALERTAS.alertas), marcadas: [], eliminadas: [] }
  server.use(
    http.get(URL_ALERTAS, () => HttpResponse.json({ mensaje: ALERTAS.mensaje, alertas: estado.alertas })),
    http.patch(`${URL_ALERTAS}/:id/read`, ({ params }) => {
      const alerta = estado.alertas.find((candidata) => candidata.id === params.id)
      alerta.leida = true
      estado.marcadas.push(params.id)
      return HttpResponse.json({ mensaje: 'Alerta marcada como leída', alerta })
    }),
    http.delete(`${URL_ALERTAS}/:id`, ({ params }) => {
      estado.alertas = estado.alertas.filter((alerta) => alerta.id !== params.id)
      estado.eliminadas.push(params.id)
      return HttpResponse.json({ mensaje: 'Alerta eliminada' })
    }),
  )
  return estado
}

async function abrirMisAlertasConEstado() {
  const estado = servidorConEstado()
  await abrirSesionPorApi('cliente@esibuy.test')
  renderApp('/alerts')
  const lista = await screen.findByRole('list', { name: 'Tus alertas' })
  return { estado, lista }
}

describe('AlertsPage · lectura de alertas', () => {
  it('HU531-CP08: una alerta nueva lleva la etiqueta «Nueva» y el botón para marcarla; una leída no, y se anuncia como leída', async () => {
    const { lista } = await abrirMisAlertasConEstado()

    const [nueva, leida] = within(lista).getAllByRole('listitem')
    expect(within(nueva).getByText('Nueva')).toBeInTheDocument()
    expect(
      within(nueva).getByRole('button', { name: 'Marcar como leída la alerta de Auriculares inalámbricos' }),
    ).toBeInTheDocument()
    expect(within(leida).queryByText('Nueva')).not.toBeInTheDocument()
    expect(within(leida).queryByRole('button', { name: /Marcar como leída/ })).not.toBeInTheDocument()
    expect(within(leida).getByText('Leída')).toBeInTheDocument()
  })

  it('HU531-CP08: la página dice cuántas alertas quedan sin leer', async () => {
    await abrirMisAlertasConEstado()

    expect(within(screen.getByRole('main')).getByText('Tienes 1 alerta sin leer')).toBeInTheDocument()
  })

  it('HU531-CP09: al marcarla como leída sigue en la lista sin el distintivo de nueva, con un mensaje de éxito y el foco en «Ver producto»', async () => {
    const user = userEvent.setup()
    const { estado, lista } = await abrirMisAlertasConEstado()
    const [nueva] = within(lista).getAllByRole('listitem')

    await user.click(within(nueva).getByRole('button', { name: /Marcar como leída/ }))

    expect(await screen.findByText('Alerta marcada como leída')).toBeInTheDocument()
    expect(estado.marcadas).toEqual(['a-2'])
    expect(within(lista).getAllByRole('listitem')).toHaveLength(2)
    expect(within(nueva).queryByText('Nueva')).not.toBeInTheDocument()
    expect(within(nueva).queryByRole('button', { name: /Marcar como leída/ })).not.toBeInTheDocument()
    expect(within(nueva).getByText('Leída')).toBeInTheDocument()
    expect(within(nueva).getByRole('link', { name: 'Ver Auriculares inalámbricos' })).toHaveFocus()
    expect(within(screen.getByRole('main')).queryByText('Tienes 1 alerta sin leer')).not.toBeInTheDocument()
  })

  it('HU531-CP09: al marcarla como leída, la campanita de la cabecera deja de avisar', async () => {
    const user = userEvent.setup()
    const { lista } = await abrirMisAlertasConEstado()
    const campanita = screen.getByRole('button', { name: 'Mis alertas' })
    await waitFor(() => expect(campanita).toHaveAccessibleDescription('Tienes 1 alerta sin leer'))

    await user.click(within(lista).getByRole('button', { name: /Marcar como leída/ }))

    await waitFor(() => expect(campanita).not.toHaveAccessibleDescription(/sin leer/))
  })

  it('HU531-CP10: si falla, avisa con un error y la alerta sigue siendo nueva', async () => {
    const user = userEvent.setup()
    const { lista } = await abrirMisAlertasConEstado()
    server.use(http.patch(`${URL_ALERTAS}/:id/read`, () => new HttpResponse(null, { status: 500 })))
    const [nueva] = within(lista).getAllByRole('listitem')

    await user.click(within(nueva).getByRole('button', { name: /Marcar como leída/ }))

    expect(
      await screen.findByText('No se ha podido marcar la alerta como leída. Inténtalo de nuevo.'),
    ).toBeInTheDocument()
    expect(within(nueva).getByText('Nueva')).toBeInTheDocument()
    expect(within(nueva).getByRole('button', { name: /Marcar como leída/ })).toBeEnabled()
  })

  it('HU531-CP10: si la alerta ya no existe, lo avisa y vuelve a pedir la lista', async () => {
    const user = userEvent.setup()
    const { estado, lista } = await abrirMisAlertasConEstado()
    server.use(
      http.patch(`${URL_ALERTAS}/:id/read`, () => {
        estado.alertas = estado.alertas.filter((alerta) => alerta.id !== 'a-2')
        return HttpResponse.json({ mensaje: 'La alerta no existe', code: 'ALERT_NOT_FOUND' }, { status: 404 })
      }),
    )

    await user.click(within(lista).getByRole('button', { name: /Marcar como leída/ }))

    expect(await screen.findByText('Esa alerta ya no existe. Hemos actualizado tu lista.')).toBeInTheDocument()
    await waitFor(() =>
      expect(within(screen.getByRole('list', { name: 'Tus alertas' })).getAllByRole('listitem')).toHaveLength(1),
    )
  })
})

// Eliminar alertas (AB#532), con «Deshacer» (decisión del equipo): la alerta desaparece al momento y un aviso flotante,
// como la notificación al iniciar sesión, permite deshacerlo; el DELETE se envía pasados 6 s (la cuenta se para con el
// ratón encima), al eliminar otra o al salir de la página. Eliminada, el aviso lo confirma y se va a los 2,5 s. Los
// temporizadores simulados también avanzan solos, para que MSW y los findBy sigan funcionando; el plazo se adelanta a
// mano.
// PENDIENTE DE CONFIRMAR CON EL EQUIPO: casos HU532-CP07 a CP10, propuestos.
const PLAZO_DESHACER_MS = 6000
const PLAZO_CIERRE_MS = 2500
const pasar = (ms) => act(() => vi.advanceTimersByTime(ms))
const eliminarBoton = (nombre) => screen.getByRole('button', { name: `Eliminar la alerta de ${nombre}` })
const avisoEliminada = () => screen.queryByRole('article', { name: 'Alerta eliminada' })

describe('AlertsPage · eliminar alertas', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('HU532-CP07: cada alerta, leída o no, tiene su botón «Eliminar»', async () => {
    const { lista } = await abrirMisAlertasConEstado()

    const [nueva, leida] = within(lista).getAllByRole('listitem')
    expect(
      within(nueva).getByRole('button', { name: 'Eliminar la alerta de Auriculares inalámbricos' }),
    ).toHaveTextContent('Eliminar')
    expect(within(leida).getByRole('button', { name: 'Eliminar la alerta de Ratón ergonómico' })).toHaveTextContent(
      'Eliminar',
    )
  })

  it('HU532-CP08: al eliminarla desaparece al momento, el foco pasa a la de al lado y un aviso permite deshacerlo; pasado el plazo se elimina en el servidor, el aviso lo confirma y se va', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    const { estado, lista } = await abrirMisAlertasConEstado()

    await user.click(eliminarBoton('Ratón ergonómico'))

    expect(within(lista).getAllByRole('listitem')).toHaveLength(1)
    expect(within(lista).queryByText('Ratón ergonómico')).not.toBeInTheDocument()
    const aviso = avisoEliminada()
    expect(aviso).toHaveTextContent('Alerta eliminada')
    expect(aviso).toHaveTextContent('Ratón ergonómico')
    expect(within(aviso).getByRole('button', { name: 'Deshacer' })).toBeInTheDocument()
    expect(eliminarBoton('Auriculares inalámbricos')).toHaveFocus()
    expect(estado.eliminadas).toEqual([])

    await pasar(PLAZO_DESHACER_MS)

    await waitFor(() => expect(estado.eliminadas).toEqual(['a-1']))
    await waitFor(() => expect(within(aviso).queryByRole('button', { name: 'Deshacer' })).not.toBeInTheDocument())
    expect(aviso).toHaveTextContent('Alerta eliminada')
    expect(within(lista).getAllByRole('listitem')).toHaveLength(1)

    await pasar(PLAZO_CIERRE_MS)

    await waitFor(() => expect(avisoEliminada()).not.toBeInTheDocument())
  })

  it('HU532-CP08: si era no leída, el contador de la página y la campanita se actualizan al momento', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    const { estado } = await abrirMisAlertasConEstado()
    const campanita = screen.getByRole('button', { name: 'Mis alertas' })
    await waitFor(() => expect(campanita).toHaveAccessibleDescription('Tienes 1 alerta sin leer'))

    await user.click(eliminarBoton('Auriculares inalámbricos'))

    expect(within(screen.getByRole('main')).queryByText('Tienes 1 alerta sin leer')).not.toBeInTheDocument()
    await waitFor(() => expect(campanita).not.toHaveAccessibleDescription(/sin leer/))
    // Y sigue igual cuando el servidor la elimina (así tampoco queda una eliminación pendiente para el test siguiente)
    await pasar(PLAZO_DESHACER_MS)
    await waitFor(() => expect(estado.eliminadas).toEqual(['a-2']))
    expect(campanita).not.toHaveAccessibleDescription(/sin leer/)
  })

  it('HU532-CP09: «Deshacer» la devuelve a la lista sin eliminarla en el servidor y con el foco en su «Eliminar»', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    const { estado, lista } = await abrirMisAlertasConEstado()
    const campanita = screen.getByRole('button', { name: 'Mis alertas' })

    await user.click(eliminarBoton('Auriculares inalámbricos'))
    await user.click(within(avisoEliminada()).getByRole('button', { name: 'Deshacer' }))

    expect(within(lista).getAllByRole('listitem')).toHaveLength(2)
    expect(avisoEliminada()).not.toBeInTheDocument()
    await waitFor(() => expect(eliminarBoton('Auriculares inalámbricos')).toHaveFocus())
    await waitFor(() => expect(campanita).toHaveAccessibleDescription('Tienes 1 alerta sin leer'))
    await pasar(PLAZO_DESHACER_MS)
    expect(estado.eliminadas).toEqual([])
  })

  it('HU532-CP09: con el ratón encima del aviso la cuenta se para y, al quitarlo, termina de contar', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    const { estado } = await abrirMisAlertasConEstado()

    await user.click(eliminarBoton('Auriculares inalámbricos'))
    const aviso = avisoEliminada()
    await pasar(PLAZO_DESHACER_MS / 2)
    await user.hover(aviso)
    await pasar(PLAZO_DESHACER_MS * 2)

    expect(estado.eliminadas).toEqual([])
    expect(screen.getByTestId('tiempo-eliminar')).toBeInTheDocument()
    expect(within(aviso).getByRole('button', { name: 'Deshacer' })).toBeInTheDocument()

    await user.unhover(aviso)
    await pasar(PLAZO_DESHACER_MS / 2 + 100)

    await waitFor(() => expect(estado.eliminadas).toEqual(['a-2']))
  })

  it('HU532-CP09: eliminar otra alerta o salir de la página envía ya la eliminación pendiente', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    const estado = servidorConEstado()
    await abrirSesionPorApi('cliente@esibuy.test')
    const { unmount } = renderApp('/alerts')
    await screen.findByRole('list', { name: 'Tus alertas' })

    await user.click(eliminarBoton('Auriculares inalámbricos'))
    await user.click(eliminarBoton('Ratón ergonómico'))
    await waitFor(() => expect(estado.eliminadas).toEqual(['a-2']))
    expect(screen.getByRole('button', { name: 'Deshacer' })).toBeInTheDocument()

    unmount()

    await waitFor(() => expect(estado.eliminadas).toEqual(['a-2', 'a-1']))
  })

  it('HU532-CP10: si falla, la alerta vuelve a la lista y se avisa del error', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    const { lista } = await abrirMisAlertasConEstado()
    server.use(http.delete(`${URL_ALERTAS}/:id`, () => new HttpResponse(null, { status: 500 })))

    await user.click(eliminarBoton('Ratón ergonómico'))
    await pasar(PLAZO_DESHACER_MS)

    expect(await screen.findByText('No se ha podido eliminar la alerta. Inténtalo de nuevo.')).toBeInTheDocument()
    expect(within(lista).getAllByRole('listitem')).toHaveLength(2)
    expect(eliminarBoton('Ratón ergonómico')).toBeEnabled()
  })

  it('HU532-CP10: si la alerta ya no existe, lo avisa y vuelve a pedir la lista', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    const { estado } = await abrirMisAlertasConEstado()
    server.use(
      http.delete(`${URL_ALERTAS}/:id`, () => {
        estado.alertas = estado.alertas.filter((alerta) => alerta.id !== 'a-1')
        return HttpResponse.json({ mensaje: 'La alerta no existe', code: 'ALERT_NOT_FOUND' }, { status: 404 })
      }),
    )

    await user.click(eliminarBoton('Ratón ergonómico'))
    await pasar(PLAZO_DESHACER_MS)

    expect(await screen.findByText('Esa alerta ya no existe. Hemos actualizado tu lista.')).toBeInTheDocument()
    expect(within(screen.getByRole('list', { name: 'Tus alertas' })).getAllByRole('listitem')).toHaveLength(1)
    expect(screen.queryByText('Ratón ergonómico')).not.toBeInTheDocument()
  })
})

// Alertas de producto nuevo de una categoría favorita (AB#530): el backend las da con el precio actual que paga el
// cliente (`producto.precioActual`, null si ya no está disponible) y su categoría (`categoria`, null si ya no está
// activa). PENDIENTE DE CONFIRMAR CON EL EQUIPO: caso HU530-CP22, propuesto.
const productoNuevo = ({ precioActual = 59.9, categoria = { id: 'cat-7', nombre: 'Periféricos' } } = {}) => ({
  mensaje: 'Alertas consultadas correctamente',
  alertas: [
    {
      id: 'a-9',
      tipo: 'PRODUCTO_NUEVO',
      fecha: '2026-11-30T10:00:00Z',
      leida: false,
      producto: { id: 'p-9', nombre: 'Teclado RGB', imagen: '', precioAnterior: null, precioNuevo: null, precioActual },
      categoria,
    },
  ],
})

describe('AlertsPage · productos nuevos', () => {
  it('HU530-CP22: una alerta de producto nuevo muestra su etiqueta, su precio actual y «Nuevo en» su categoría, enlazada al catálogo filtrado', async () => {
    await abrirMisAlertas(productoNuevo())

    const alerta = within(await screen.findByRole('list', { name: 'Tus alertas' })).getByRole('listitem')
    expect(within(alerta).getByText('¡Novedad!')).toBeInTheDocument()
    expect(within(alerta).getByText('Nueva')).toBeInTheDocument()
    expect(within(alerta).getByText(/59,90/)).toBeInTheDocument()
    expect(within(alerta).getByText(/Nuevo en/)).toBeInTheDocument()
    expect(within(alerta).getByRole('link', { name: 'Ver más productos de Periféricos' })).toHaveAttribute(
      'href',
      '/products?category=cat-7',
    )
    expect(within(alerta).getByRole('link', { name: 'Ver Teclado RGB' })).toHaveAttribute('href', '/products/p-9')
  })

  it('HU530-CP22: si el producto ya no está disponible lo dice sin precio, y si su categoría ya no está activa no la enlaza', async () => {
    await abrirMisAlertas(productoNuevo({ precioActual: null, categoria: null }))

    const alerta = within(await screen.findByRole('list', { name: 'Tus alertas' })).getByRole('listitem')
    expect(within(alerta).getByText('Ya no está disponible')).toBeInTheDocument()
    expect(within(alerta).queryByText(/€/)).not.toBeInTheDocument()
    expect(within(alerta).getByText('Nuevo en una de tus categorías favoritas')).toBeInTheDocument()
    expect(within(alerta).queryByRole('link', { name: /Ver más productos de/ })).not.toBeInTheDocument()
  })

  it('HU530-CP22: al pulsar la categoría se abre el catálogo filtrado por ella', async () => {
    const user = userEvent.setup()
    await abrirMisAlertas(productoNuevo({ categoria: { id: 'cat-2', nombre: 'Hogar' } }))

    await user.click(await screen.findByRole('link', { name: 'Ver más productos de Hogar' }))

    await esperarRuta('/products')
    await waitFor(() =>
      expect(screen.getByRole('combobox', { name: /categoría/i })).toHaveValue('Hogar'),
    )
  })
})

// Aviso flotante al marcar como leída y «Marcar todas como leídas» (AB#530): el mismo aviso premium que al eliminar,
// abajo a la derecha, que se va solo (la cuenta se para con el ratón encima). PENDIENTE DE CONFIRMAR CON EL EQUIPO:
// casos HU530-CP29 a CP31, propuestos.
const PLAZO_AVISO_MS = 4000
const aviso = (nombre) => screen.queryByRole('article', { name: nombre })

function servidorConMarcarTodas() {
  const estado = servidorConEstado()
  estado.todas = 0
  server.use(
    http.patch(`${URL_ALERTAS}/read`, () => {
      estado.todas += 1
      const marcadas = estado.alertas.filter((alerta) => !alerta.leida).length
      estado.alertas.forEach((alerta) => {
        alerta.leida = true
      })
      return HttpResponse.json({ mensaje: 'Alertas marcadas como leídas', marcadas })
    }),
  )
  return estado
}

describe('AlertsPage · aviso de leída y marcar todas', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('HU530-CP29: al marcarla como leída sale un aviso flotante con la foto del producto y su nombre, que se va solo', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    const { lista } = await abrirMisAlertasConEstado()

    await user.click(within(lista).getByRole('button', { name: /Marcar como leída/ }))

    const flotante = await screen.findByRole('article', { name: 'Alerta marcada como leída' })
    expect(within(flotante).getByText('Auriculares inalámbricos')).toBeInTheDocument()
    expect(within(flotante).getByRole('presentation')).toHaveAttribute('src', 'https://tienda.test/auriculares.png')
    expect(within(flotante).getByTestId('tiempo-aviso-alerta')).toBeInTheDocument()

    await pasar(PLAZO_AVISO_MS + 100)
    await waitFor(() => expect(aviso('Alerta marcada como leída')).not.toBeInTheDocument())
  })

  it('HU530-CP29: si no se puede marcar, el aviso flotante es de error y con el ratón encima no se va', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    const { lista } = await abrirMisAlertasConEstado()
    server.use(http.patch(`${URL_ALERTAS}/:id/read`, () => new HttpResponse(null, { status: 500 })))

    await user.click(within(lista).getByRole('button', { name: /Marcar como leída/ }))

    const texto = 'No se ha podido marcar la alerta como leída. Inténtalo de nuevo.'
    const flotante = await screen.findByRole('article', { name: texto })
    await user.hover(flotante)
    await pasar(PLAZO_AVISO_MS + 100)
    expect(aviso(texto)).toBeInTheDocument()
    expect(within(screen.getByRole('main')).queryByRole('alert')).not.toBeInTheDocument()
  })

  it('HU530-CP30: «Marcar todas como leídas» las marca todas de una vez, quita el contador y lo confirma con el aviso flotante', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    const estado = servidorConMarcarTodas()
    await abrirSesionPorApi('cliente@esibuy.test')
    renderApp('/alerts')
    const lista = await screen.findByRole('list', { name: 'Tus alertas' })

    await user.click(screen.getByRole('button', { name: 'Marcar todas como leídas' }))

    expect(await screen.findByRole('article', { name: 'Alertas marcadas como leídas' })).toBeInTheDocument()
    expect(estado.todas).toBe(1)
    expect(within(lista).queryByText('Nueva')).not.toBeInTheDocument()
    expect(within(screen.getByRole('main')).queryByText(/sin leer/)).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Marcar todas como leídas' })).not.toBeInTheDocument()
  })

  it('HU530-CP31: al llegar desde la campanita con una alerta elegida, esa alerta se resalta y recibe el foco', async () => {
    servidorConEstado()
    await abrirSesionPorApi('cliente@esibuy.test')
    renderApp({ pathname: '/alerts', state: { destacada: 'a-1' } })

    const lista = await screen.findByRole('list', { name: 'Tus alertas' })
    const [, elegida] = within(lista).getAllByRole('listitem')
    const enlace = within(elegida).getByRole('link', { name: 'Ratón ergonómico' })
    await waitFor(() => expect(enlace).toHaveFocus())
    expect(within(elegida).getByRole('article')).toHaveAttribute('data-destacada', 'true')
    expect(within(lista).getAllByRole('listitem')[0].querySelector('[data-destacada]')).toBeNull()
  })
})

// Paginación de las alertas, por si un cliente acumula muchas (sin HU: mejora técnica). El backend responde por
// páginas de 10 con page, size, totalItems, totalPages y sinLeer, las sin leer de todas las páginas.
const alertaDePagina = (numero) => ({
  id: `a-${numero}`,
  tipo: 'DISPONIBILIDAD',
  fecha: '2026-11-25T18:30:00Z',
  leida: true,
  producto: { id: `p-${numero}`, nombre: `Producto ${numero}`, imagen: '', precioAnterior: null, precioNuevo: null },
})

function servidorPaginado({ total, sinLeer = 0 }) {
  const pedidas = []
  const todas = Array.from({ length: total }, (_, indice) => alertaDePagina(indice + 1))
  server.use(
    http.get(URL_ALERTAS, ({ request }) => {
      const { searchParams } = new URL(request.url)
      const page = Number(searchParams.get('page'))
      const size = Number(searchParams.get('size'))
      pedidas.push(page)
      return HttpResponse.json({
        mensaje: 'Alertas consultadas correctamente',
        alertas: todas.slice((page - 1) * size, page * size),
        page,
        size,
        totalItems: total,
        totalPages: Math.ceil(total / size),
        sinLeer,
      })
    }),
  )
  return pedidas
}

describe('AlertsPage · paginación', () => {
  it('paginación de alertas: con más de una página se ve el paginador y «Siguiente» pide y muestra la siguiente', async () => {
    const user = userEvent.setup()
    const pedidas = servidorPaginado({ total: 12 })
    await abrirSesionPorApi('cliente@esibuy.test')
    renderApp('/alerts')

    const lista = await screen.findByRole('list', { name: 'Tus alertas' })
    expect(within(lista).getAllByRole('listitem')).toHaveLength(10)
    const paginacion = screen.getByRole('navigation', { name: 'Paginación' })
    expect(paginacion).toHaveTextContent('Mostrando 1–10 de 12 alertas')

    await user.click(within(paginacion).getByRole('button', { name: 'Siguiente' }))

    await waitFor(() =>
      expect(within(screen.getByRole('list', { name: 'Tus alertas' })).getAllByRole('listitem')).toHaveLength(2),
    )
    expect(screen.getByText('Producto 12')).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Paginación' })).toHaveTextContent('Página 2 de 2')
    expect(pedidas).toContain(2)
  })

  it('paginación de alertas: con una sola página no hay paginador', async () => {
    servidorPaginado({ total: 3 })
    await abrirSesionPorApi('cliente@esibuy.test')
    renderApp('/alerts')

    await screen.findByRole('list', { name: 'Tus alertas' })
    expect(screen.queryByRole('navigation', { name: 'Paginación' })).not.toBeInTheDocument()
  })

  it('paginación de alertas: la página y la campanita cuentan las sin leer de todas las páginas, no solo las que se ven', async () => {
    servidorPaginado({ total: 12, sinLeer: 7 })
    await abrirSesionPorApi('cliente@esibuy.test')
    renderApp('/alerts')

    await screen.findByRole('list', { name: 'Tus alertas' })
    expect(await within(screen.getByRole('main')).findByText('Tienes 7 alertas sin leer')).toBeInTheDocument()
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Mis alertas' })).toHaveAccessibleDescription('Tienes 7 alertas sin leer'),
    )
  })
})

// Arrastra un aviso flotante con un dedo, `dx` en horizontal y `dy` en vertical
function arrastrar(elemento, dx, dy = 0) {
  const inicio = { clientX: 200, clientY: 40 }
  const fin = { clientX: 200 + dx, clientY: 40 + dy }
  fireEvent.touchStart(elemento, { touches: [inicio], changedTouches: [inicio] })
  fireEvent.touchMove(elemento, { touches: [fin], changedTouches: [fin] })
  fireEvent.touchEnd(elemento, { touches: [], changedTouches: [fin] })
}

describe('AlertsPage · avisos flotantes en el móvil', () => {
  let restaurar = () => {}

  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
  })

  afterEach(() => {
    restaurar()
    restaurar = () => {}
    vi.useRealTimers()
  })

  it('movil-notificaciones: el aviso de marcar como leída se descarta deslizándolo hacia arriba', async () => {
    restaurar = simularMovil()
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    const { lista } = await abrirMisAlertasConEstado()
    await user.click(within(lista).getByRole('button', { name: /Marcar como leída/ }))
    const flotante = await screen.findByRole('article', { name: 'Alerta marcada como leída' })

    arrastrar(flotante, 0, -40)
    await pasar(300)

    await waitFor(() => expect(aviso('Alerta marcada como leída')).not.toBeInTheDocument())
  })

  it('movil-notificaciones: deslizar el aviso de eliminar es como dejar que acabe el plazo: se elimina, no se deshace', async () => {
    restaurar = simularMovil()
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    const { estado, lista } = await abrirMisAlertasConEstado()
    await user.click(eliminarBoton('Ratón ergonómico'))

    arrastrar(avisoEliminada(), -150)

    await waitFor(() => expect(estado.eliminadas).toEqual(['a-1']))
    expect(within(lista).queryByText('Ratón ergonómico')).not.toBeInTheDocument()
    await pasar(PLAZO_CIERRE_MS + 300)
    await waitFor(() => expect(avisoEliminada()).not.toBeInTheDocument())
  })

  it('movil-notificaciones: en escritorio deslizar un aviso no lo cierra ni elimina nada antes de tiempo', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    const { estado } = await abrirMisAlertasConEstado()
    await user.click(eliminarBoton('Ratón ergonómico'))

    arrastrar(avisoEliminada(), -150)
    await pasar(500)

    expect(within(avisoEliminada()).getByRole('button', { name: 'Deshacer' })).toBeInTheDocument()
    expect(estado.eliminadas).toEqual([])
    await pasar(PLAZO_DESHACER_MS)
    await waitFor(() => expect(estado.eliminadas).toEqual(['a-1']))
  })
})
