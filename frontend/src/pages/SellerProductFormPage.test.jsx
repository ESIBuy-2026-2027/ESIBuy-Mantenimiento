import { describe, it, expect } from 'vitest'
import { fireEvent, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { server } from '../mocks/server'
import { abrirSesionPorApi, renderApp } from '../test/renderApp'
import { elegirCategoria, retener } from '../test/utils'

const VENDEDOR = 'vendedor@esibuy.test'
const RUTA_NUEVO = '/seller/products/new'
const NOMBRE_EN_USO = 'Este nombre ya está en uso en tus productos. Usa uno distinto.'

const campoCategoria = () => screen.getByRole('combobox', { name: /categoría/i })

async function abrirFormulario(ruta = RUTA_NUEVO, titulo = /añadir producto/i) {
  await abrirSesionPorApi(VENDEDOR)
  renderApp(ruta)
  await screen.findByRole('heading', { level: 1, name: titulo })
  await screen.findByRole('combobox', { name: /categoría/i })
}

function capturarEnvio(metodo, ruta, respuesta) {
  const envio = { cuerpo: null, llamadas: 0 }
  server.use(
    http[metodo](ruta, async ({ request }) => {
      envio.llamadas += 1
      envio.cuerpo = await request.json()
      return respuesta()
    }),
  )
  return envio
}

async function rellenarFormularioValido(user) {
  await user.type(screen.getByLabelText(/^nombre/i), 'Lámpara de pie')
  await elegirCategoria(user, 'Hogar')
  await user.type(screen.getByLabelText(/^precio/i), '45')
}

async function esperarRuta(ruta) {
  await waitFor(() => expect(screen.getByTestId('ruta-actual')).toHaveTextContent(new RegExp(`^${ruta}$`)))
}

describe('SellerProductFormPage (HU31): alta, campos', () => {
  it('sellerProductFormPage_muestraTodosLosCamposDelProducto', async () => {
    await abrirFormulario()

    expect(screen.getByLabelText(/^nombre/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/^descripción/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/^precio/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/^stock/i)).toBeInTheDocument()
    expect(screen.queryByLabelText(/^url de la imagen/i)).not.toBeInTheDocument()
    expect(screen.getByLabelText('Archivo de imagen')).toHaveAttribute('accept', 'image/jpeg,image/png')
    expect(campoCategoria()).toBeInTheDocument()
    expect(screen.getByRole('switch', { name: 'Disponible para la venta' })).toBeChecked()
    expect(screen.getByLabelText(/^descuento general \(%\)/i)).toHaveValue('')
    expect(screen.getByLabelText(/^descuento adicional premium \(%\)/i)).toHaveValue('')
    expect(screen.getByRole('button', { name: /^guardar$/i })).toBeInTheDocument()
  })

  it('sellerProductFormPage_enAlta_empiezaConElFormularioVacio', async () => {
    await abrirFormulario()

    expect(screen.getByLabelText(/^nombre/i)).toHaveValue('')
    expect(screen.getByLabelText(/^precio/i)).toHaveValue('')
    expect(campoCategoria()).toHaveTextContent('Selecciona una categoría')
  })

  it('sellerProductFormPage_explicaQueLosDescuentosSeAcumulan', async () => {
    await abrirFormulario()

    expect(screen.getByText(/ambos descuentos se acumulan/i)).toBeInTheDocument()
    expect(screen.queryByText(/no se acumulan/i)).not.toBeInTheDocument()
  })

  it('sellerProductFormPage_muestraAmbosCamposDeDescuentoYSonOpcionales', async () => {
    await abrirFormulario()

    expect(screen.getByLabelText(/^descuento general \(%\)/i)).not.toBeRequired()
    expect(screen.getByLabelText(/^descuento adicional premium \(%\)/i)).not.toBeRequired()
    expect(screen.getByText(/si dejas un campo vacío, ese descuento no se aplicará/i)).toBeInTheDocument()
  })

  it('sellerProductFormPage_limitaLosDescuentosADosDigitos', async () => {
    const user = userEvent.setup()
    await abrirFormulario()

    const descuento = screen.getByLabelText(/^descuento general \(%\)/i)
    expect(descuento).toHaveAttribute('maxLength', '2')
    expect(descuento).toHaveAttribute('inputmode', 'numeric')

    await user.type(descuento, '11111')

    expect(descuento).toHaveValue('11')
  })

  it('sellerProductFormPage_alPulsarCancelar_vuelveAlListadoSinGuardar', async () => {
    const user = userEvent.setup()
    const envio = capturarEnvio('post', '/api/seller/products', () => HttpResponse.json({}, { status: 201 }))
    await abrirFormulario()

    await user.click(screen.getByRole('link', { name: /cancelar/i }))

    await esperarRuta('/seller/products')
    expect(envio.llamadas).toBe(0)
  })

  it('sellerProductFormPage_sinSesion_redirigeAlLogin', async () => {
    renderApp(RUTA_NUEVO)

    await waitFor(() => expect(screen.getByTestId('ruta-actual')).toHaveTextContent(new RegExp('^/login$')))
  })

  it('sellerProductFormPage_conSesionDeCliente_noMuestraElFormulario', async () => {
    await abrirSesionPorApi('cliente@esibuy.test')
    renderApp(RUTA_NUEVO)

    await esperarRuta('/products')
    expect(screen.queryByRole('button', { name: /^guardar$/i })).not.toBeInTheDocument()
  })

  it('sellerProductFormPage_conErrorAlCargarLasCategorias_avisaYPermiteReintentar', async () => {
    server.use(http.get('/api/categorias', () => new HttpResponse(null, { status: 500 }), { once: true }))
    const user = userEvent.setup()
    await abrirSesionPorApi(VENDEDOR)
    renderApp(RUTA_NUEVO)

    expect(await screen.findByText(/no se han podido cargar las categorías/i)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /reintentar/i }))

    expect(await screen.findByRole('combobox', { name: /categoría/i })).toBeInTheDocument()
  })
})

describe('SellerProductFormPage (HU31): validación', () => {
  it('sellerProductFormPage_alGuardarVacio_muestraTodosLosErroresALaVezYNoLlamaAlServidor', async () => {
    const user = userEvent.setup()
    const envio = capturarEnvio('post', '/api/seller/products', () => HttpResponse.json({}, { status: 201 }))
    await abrirFormulario()

    await user.click(screen.getByRole('button', { name: /^guardar$/i }))

    expect(screen.getByText(/introduce el nombre del producto/i)).toBeInTheDocument()
    expect(screen.getByText(/elige una categoría/i)).toBeInTheDocument()
    expect(screen.getByText(/introduce el precio/i)).toBeInTheDocument()
    expect(envio.llamadas).toBe(0)
    expect(screen.getByTestId('ruta-actual')).toHaveTextContent(new RegExp(`^${RUTA_NUEVO}$`))
  })

  it('VEN-08: el precio filtra letras y admite punto o coma decimal; el stock sigue siendo entero', async () => {
    const user = userEvent.setup()
    await abrirFormulario()

    const precio = screen.getByLabelText(/^precio/i)
    const stock = screen.getByLabelText(/^stock/i)

    await user.type(precio, '12a.5b')
    await user.type(stock, '-3.5')

    expect(precio).toHaveValue('12.5')
    expect(stock).toHaveValue('35')

    await user.clear(precio)
    await user.type(precio, '12,50')
    expect(precio).toHaveValue('12,50')
  })

  it('sellerProductFormPage_conPrecioCero_muestraQueDebeSerMayorQueCero', async () => {
    const user = userEvent.setup()
    await abrirFormulario()

    await rellenarFormularioValido(user)
    await user.clear(screen.getByLabelText(/^precio/i))
    await user.type(screen.getByLabelText(/^precio/i), '0')
    await user.click(screen.getByRole('button', { name: /^guardar$/i }))

    expect(screen.getByText(/el precio debe ser un número mayor que 0/i)).toBeInTheDocument()
  })

  it('sellerProductFormPage_noPermiteIntroducirStockNegativo', async () => {
    const user = userEvent.setup()
    await abrirFormulario()

    const stock = screen.getByLabelText(/^stock/i)
    await user.type(stock, '-1')

    expect(stock).toHaveValue('1')
  })

  it('sellerProductFormPage_rechazaDescuentoFueraDelRango_0', async () => {
    const user = userEvent.setup()
    await abrirFormulario()

    await rellenarFormularioValido(user)
    await user.type(screen.getByLabelText(/^descuento general \(%\)/i), '0')
    await user.click(screen.getByRole('button', { name: /^guardar$/i }))

    expect(screen.getByText(/número entero entre 1 y 99/i)).toBeInTheDocument()
  })

  it('sellerProductFormPage_alCorregirUnCampoTrasUnIntentoFallido_loValidaEnVivo', async () => {
    const user = userEvent.setup()
    await abrirFormulario()
    await user.click(screen.getByRole('button', { name: /^guardar$/i }))
    expect(screen.getByText(/introduce el nombre del producto/i)).toBeInTheDocument()

    await user.type(screen.getByLabelText(/^nombre/i), 'Lámpara')

    expect(screen.queryByText(/introduce el nombre del producto/i)).not.toBeInTheDocument()
    expect(screen.getByText(/introduce el precio/i)).toBeInTheDocument()
  })

  it('sellerProductFormPage_antesDelPrimerIntento_noMuestraErrores', async () => {
    const user = userEvent.setup()
    await abrirFormulario()

    await user.type(screen.getByLabelText(/^nombre/i), 'a')
    await user.clear(screen.getByLabelText(/^nombre/i))

    expect(screen.queryByText(/introduce el nombre del producto/i)).not.toBeInTheDocument()
  })

})

describe('SellerProductFormPage (HU31): alta, guardado', () => {
  it('sellerProductFormPage_alGuardarUnProductoValido_enviaSusDatosSinIdentificarAlVendedor', async () => {
    const user = userEvent.setup()
    const envio = capturarEnvio('post', '/api/seller/products', () => HttpResponse.json({ id: 'p-nuevo' }, { status: 201 }))
    await abrirFormulario()

    await rellenarFormularioValido(user)
    await user.clear(screen.getByLabelText(/^precio/i))
    await user.type(screen.getByLabelText(/^precio/i), '45,99')
    await user.type(screen.getByLabelText(/^stock/i), '7')
    await user.type(screen.getByLabelText(/^descuento general \(%\)/i), '10')
    await user.click(screen.getByRole('button', { name: /^guardar$/i }))

    await esperarRuta('/seller/products')
    expect(envio.cuerpo).toEqual({
      nombre: 'Lámpara de pie',
      descripcion: '',
      precio: 45.99,
      stock: 7,
      categoriaId: 'cat-2',
      imagen: '',
      disponible: true,
      descuento: { activo: true, porcentaje: 10 },
      descuentoPremium: { activo: false, porcentaje: null },
    })
  })

  it('sellerProductFormPage_conStockVacio_loEnviaComoCero', async () => {
    const user = userEvent.setup()
    const envio = capturarEnvio('post', '/api/seller/products', () => HttpResponse.json({ id: 'p-nuevo' }, { status: 201 }))
    await abrirFormulario()

    await rellenarFormularioValido(user)
    await user.click(screen.getByRole('button', { name: /^guardar$/i }))

    await esperarRuta('/seller/products')
    expect(envio.cuerpo.stock).toBe(0)
  })

  it('sellerProductFormPage_alDesmarcarDisponible_loEnviaComoNoDisponible', async () => {
    const user = userEvent.setup()
    const envio = capturarEnvio('post', '/api/seller/products', () => HttpResponse.json({ id: 'p-nuevo' }, { status: 201 }))
    await abrirFormulario()

    await rellenarFormularioValido(user)
    await user.click(screen.getByRole('switch', { name: 'Disponible para la venta' }))
    await user.click(screen.getByRole('button', { name: /^guardar$/i }))

    await esperarRuta('/seller/products')
    expect(envio.cuerpo.disponible).toBe(false)
  })

  it('sellerProductFormPage_tras_guardar_elListadoMuestraElAvisoDeProductoGuardado', async () => {
    const user = userEvent.setup()
    await abrirFormulario()

    await rellenarFormularioValido(user)
    await user.click(screen.getByRole('button', { name: /^guardar$/i }))

    expect(await screen.findByText(/producto guardado correctamente/i)).toBeInTheDocument()
    expect(await screen.findByRole('heading', { level: 1, name: /mis productos/i })).toBeInTheDocument()
  })

  it('sellerProductFormPage_conErrorDeServidor_muestraMensajeSinDetallesInternosYNoSale', async () => {
    server.use(
      http.post('/api/seller/products', () => HttpResponse.json({ message: 'MongoTimeoutException' }, { status: 500 })),
    )
    const user = userEvent.setup()
    await abrirFormulario()

    await rellenarFormularioValido(user)
    await user.click(screen.getByRole('button', { name: /^guardar$/i }))

    expect(await screen.findByText(/no se ha podido guardar el producto/i)).toBeInTheDocument()
    expect(screen.queryByText(/mongotimeout/i)).not.toBeInTheDocument()
    expect(screen.getByTestId('ruta-actual')).toHaveTextContent(new RegExp(`^${RUTA_NUEVO}$`))
    expect(screen.getByLabelText(/^nombre/i)).toHaveValue('Lámpara de pie')
  })

  it('sellerProductFormPage_cuandoElServidorRechazaLosDatos_muestraElMismoMensajeGenerico', async () => {
    server.use(http.post('/api/seller/products', () => HttpResponse.json({ code: 'VALIDATION_ERROR' }, { status: 400 })))
    const user = userEvent.setup()
    await abrirFormulario()

    await rellenarFormularioValido(user)
    await user.click(screen.getByRole('button', { name: /^guardar$/i }))

    expect(await screen.findByText(/no se ha podido guardar el producto/i)).toBeInTheDocument()
  })

  it('sellerProductFormPage_mientrasGuarda_deshabilitaElBotonParaNoDuplicar', async () => {
    const user = userEvent.setup()
    const envio = retener()
    let llamadas = 0
    server.use(
      http.post('/api/seller/products', async () => {
        llamadas += 1
        await envio.espera
        return HttpResponse.json({ id: 'p-nuevo' }, { status: 201 })
      }),
    )
    await abrirFormulario()

    await rellenarFormularioValido(user)
    const guardar = screen.getByRole('button', { name: /^guardar$/i })
    await user.click(guardar)
    await waitFor(() => expect(guardar).toBeDisabled())
    await user.click(guardar)
    envio.soltar()

    await esperarRuta('/seller/products')
    expect(llamadas).toBe(1)
  })
})

describe('SellerProductFormPage (HU31): categoría en un desplegable', () => {
  it('HU31-CP26: la categoría se elige en un desplegable con las categorías actuales', async () => {
    const user = userEvent.setup()
    await abrirFormulario()

    await user.click(campoCategoria())

    expect(screen.getAllByRole('option').map((opcion) => opcion.textContent)).toEqual(['Tecnología', 'Hogar'])
    expect(screen.queryByRole('radio', { name: 'Tecnología' })).not.toBeInTheDocument()
  })

  it('VEN-08: se selecciona una categoría del desplegable y se envía su identificador', async () => {
    const user = userEvent.setup()
    const envio = capturarEnvio('post', '/api/seller/products', () => HttpResponse.json({ id: 'p-nuevo' }, { status: 201 }))
    await abrirFormulario()

    await user.type(screen.getByLabelText(/^nombre/i), 'Lámpara de pie')
    await user.click(campoCategoria())
    await user.click(screen.getByRole('option', { name: 'Hogar' }))
    await user.type(screen.getByLabelText(/^precio/i), '45')
    await user.click(screen.getByRole('button', { name: /^guardar$/i }))

    await esperarRuta('/seller/products')
    expect(envio.cuerpo.categoriaId).toBe('cat-2')
  })
})

describe('SellerProductFormPage (HU31): nombre repetido', () => {
  it('HU31-CP27: un nombre que el vendedor ya usa se marca en el campo Nombre con un mensaje propio', async () => {
    const user = userEvent.setup()
    await abrirFormulario()

    await user.type(screen.getByLabelText(/^nombre/i), 'teclado MECÁNICO')
    await elegirCategoria(user, 'Tecnología')
    await user.type(screen.getByLabelText(/^precio/i), '20')
    await user.click(screen.getByRole('button', { name: /^guardar$/i }))

    expect(await screen.findByText(NOMBRE_EN_USO)).toBeInTheDocument()
    expect(screen.getByLabelText(/^nombre/i)).toHaveAttribute('aria-invalid', 'true')
    expect(screen.queryByText(/no se ha podido guardar el producto/i)).not.toBeInTheDocument()
    expect(screen.getByTestId('ruta-actual')).toHaveTextContent(new RegExp(`^${RUTA_NUEVO}$`))
  })

  it('HU31-CP27: al cambiar el nombre desaparece el aviso de nombre repetido', async () => {
    server.use(
      http.post('/api/seller/products', () =>
        HttpResponse.json({ code: 'PRODUCT_NAME_ALREADY_EXISTS' }, { status: 409 }),
      ),
    )
    const user = userEvent.setup()
    await abrirFormulario()

    await rellenarFormularioValido(user)
    await user.click(screen.getByRole('button', { name: /^guardar$/i }))
    expect(await screen.findByText(NOMBRE_EN_USO)).toBeInTheDocument()

    await user.type(screen.getByLabelText(/^nombre/i), ' grande')

    expect(screen.queryByText(NOMBRE_EN_USO)).not.toBeInTheDocument()
  })
})

describe('SellerProductFormPage (HU34): edición', () => {
  const RUTA_EDITAR = '/seller/products/p-1/edit'

  it('HU34-CP13: desde la edición puede volver al listado de mis productos sin guardar', async () => {
    const user = userEvent.setup()
    const envio = capturarEnvio('put', '/api/seller/products/:id', () => HttpResponse.json({ id: 'p-1' }))
    await abrirFormulario(RUTA_EDITAR, /editar producto/i)

    await user.click(screen.getByRole('link', { name: /volver a mis productos/i }))

    await esperarRuta('/seller/products')
    expect(envio.llamadas).toBe(0)
  })

  it('HU34-CP12: la vista de edición se abre con los datos actuales del producto', async () => {
    await abrirFormulario(RUTA_EDITAR, /editar producto/i)

    await waitFor(() => expect(screen.getByLabelText(/^nombre/i)).toHaveValue('Auriculares inalámbricos'))
    expect(screen.getByLabelText(/^precio/i)).toHaveValue('59.9')
    expect(screen.getByLabelText(/^stock/i)).toHaveValue('34')
    expect(campoCategoria()).toHaveTextContent('Tecnología')
    expect(screen.getByLabelText(/^descripción/i)).toHaveValue('Descripción de Auriculares inalámbricos.')
  })

  it('HU34-CP12: la vista de edición muestra los descuentos activos del producto', async () => {
    await abrirFormulario(RUTA_EDITAR, /editar producto/i)

    await waitFor(() => expect(screen.getByLabelText(/^descuento general \(%\)/i)).toHaveValue('10'))
    expect(screen.getByLabelText(/^descuento adicional premium \(%\)/i)).toHaveValue('15')
  })

  it('HU34-CP13: al guardar, envía los cambios al producto indicado y vuelve al listado con un aviso', async () => {
    const user = userEvent.setup()
    const envio = capturarEnvio('put', '/api/seller/products/:id', () => HttpResponse.json({ id: 'p-1' }))
    await abrirFormulario(RUTA_EDITAR, /editar producto/i)
    await waitFor(() => expect(screen.getByLabelText(/^nombre/i)).toHaveValue('Auriculares inalámbricos'))

    await user.clear(screen.getByLabelText(/^precio/i))
    await user.type(screen.getByLabelText(/^precio/i), '49,75')
    await user.click(screen.getByRole('button', { name: /^guardar$/i }))

    await esperarRuta('/seller/products')
    expect(envio.cuerpo).toMatchObject({ nombre: 'Auriculares inalámbricos', precio: 49.75, stock: 34 })
    expect(await screen.findByText(/cambios guardados/i)).toBeInTheDocument()
  })

  // Decisión del equipo: se envía el stock que se vio al abrir el producto, para no recuperar stock vendido entretanto
  it('HU34-CP22: al guardar la edición envía también el stock que vio al abrir el producto', async () => {
    const user = userEvent.setup()
    const envio = capturarEnvio('put', '/api/seller/products/:id', () => HttpResponse.json({ id: 'p-1' }))
    await abrirFormulario(RUTA_EDITAR, /editar producto/i)
    await waitFor(() => expect(screen.getByLabelText(/^stock/i)).toHaveValue('34'))

    await user.clear(screen.getByLabelText(/^stock/i))
    await user.type(screen.getByLabelText(/^stock/i), '50')
    await user.click(screen.getByRole('button', { name: /^guardar$/i }))

    await esperarRuta('/seller/products')
    expect(envio.cuerpo).toMatchObject({ stock: 50, stockEsperado: 34 })
  })

  it('HU34-CP22: si el stock ha cambiado mientras editaba, avisa, no sale del formulario y permite recargar el producto', async () => {
    const user = userEvent.setup()
    let cargas = 0
    server.use(
      // Sin respuesta: la petición sigue al mock normal; aquí solo se cuentan las cargas del producto
      http.get('/api/seller/products/:id', () => {
        cargas += 1
      }),
    )
    capturarEnvio('put', '/api/seller/products/:id', () =>
      HttpResponse.json({ code: 'PRODUCT_STOCK_CHANGED' }, { status: 409 }),
    )
    await abrirFormulario(RUTA_EDITAR, /editar producto/i)
    await waitFor(() => expect(screen.getByLabelText(/^nombre/i)).toHaveValue('Auriculares inalámbricos'))

    await user.click(screen.getByRole('button', { name: /^guardar$/i }))

    expect(await screen.findByText(/el stock de este producto ha cambiado mientras lo editabas/i)).toBeInTheDocument()
    expect(screen.getByTestId('ruta-actual')).toHaveTextContent(new RegExp(`^${RUTA_EDITAR}$`))

    await user.click(screen.getByRole('button', { name: 'Recargar el producto' }))

    await waitFor(() => expect(cargas).toBe(2))
    expect(screen.queryByText(/el stock de este producto ha cambiado/i)).not.toBeInTheDocument()
  })

  it('HU34-CP14: la edición aplica las mismas validaciones que el alta', async () => {
    const user = userEvent.setup()
    await abrirFormulario(RUTA_EDITAR, /editar producto/i)
    await waitFor(() => expect(screen.getByLabelText(/^nombre/i)).toHaveValue('Auriculares inalámbricos'))

    await user.clear(screen.getByLabelText(/^nombre/i))
    await user.click(screen.getByRole('button', { name: /^guardar$/i }))

    expect(screen.getByText(/introduce el nombre del producto/i)).toBeInTheDocument()
    expect(screen.getByTestId('ruta-actual')).toHaveTextContent(new RegExp(`^${RUTA_EDITAR}$`))
  })

  it('HU34-CP18: si el nombre ya lo tiene otro producto del vendedor, lo indica y no sale del formulario', async () => {
    const user = userEvent.setup()
    capturarEnvio('put', '/api/seller/products/:id', () =>
      HttpResponse.json({ code: 'PRODUCT_NAME_ALREADY_EXISTS' }, { status: 409 }),
    )
    await abrirFormulario(RUTA_EDITAR, /editar producto/i)
    await waitFor(() => expect(screen.getByLabelText(/^nombre/i)).toHaveValue('Auriculares inalámbricos'))

    await user.clear(screen.getByLabelText(/^nombre/i))
    await user.type(screen.getByLabelText(/^nombre/i), 'Teclado mecánico')
    // La edición admite precios decimales igual que el alta.
    await user.clear(screen.getByLabelText(/^precio/i))
    await user.type(screen.getByLabelText(/^precio/i), '59')
    await user.click(screen.getByRole('button', { name: /^guardar$/i }))

    expect(await screen.findByText(NOMBRE_EN_USO)).toBeInTheDocument()
    expect(screen.getByLabelText(/^nombre/i)).toHaveAttribute('aria-invalid', 'true')
    expect(screen.queryByText(/no se ha podido guardar el producto/i)).not.toBeInTheDocument()
    expect(screen.getByTestId('ruta-actual')).toHaveTextContent(new RegExp(`^${RUTA_EDITAR}$`))
  })

  it('HU34-CP15: un producto de otro vendedor no muestra el formulario', async () => {
    await abrirSesionPorApi(VENDEDOR)
    renderApp('/seller/products/p-24/edit')

    expect(await screen.findByText(/no se ha encontrado el producto/i)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^guardar$/i })).not.toBeInTheDocument()
  })

  it('HU34-CP15: un producto inexistente no muestra el formulario', async () => {
    await abrirSesionPorApi(VENDEDOR)
    renderApp('/seller/products/no-existe/edit')

    expect(await screen.findByText(/no se ha encontrado el producto/i)).toBeInTheDocument()
  })

  it('HU34-CP16: si el producto no carga, muestra un error y permite reintentar', async () => {
    server.use(http.get('/api/seller/products/:id', () => new HttpResponse(null, { status: 500 }), { once: true }))
    const user = userEvent.setup()
    await abrirSesionPorApi(VENDEDOR)
    renderApp(RUTA_EDITAR)

    expect(await screen.findByText(/no se ha podido cargar el producto/i)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /reintentar/i }))

    expect(await screen.findByRole('heading', { level: 1, name: /editar producto/i })).toBeInTheDocument()
    await waitFor(() => expect(screen.getByLabelText(/^nombre/i)).toHaveValue('Auriculares inalámbricos'))
  })
})


describe('SellerProductFormPage: subida de imágenes', () => {
  it('permite arrastrar y soltar una imagen en el área de carga', async () => {
    const user = userEvent.setup()
    const llamadas = { alta: 0, subida: 0 }

    server.use(
      http.post('/api/seller/products', async ({ request }) => {
        llamadas.alta += 1
        await request.json()
        return HttpResponse.json({ id: 'p-drop' }, { status: 201 })
      }),
      http.post('/api/seller/products/p-drop/image', async () => {
        llamadas.subida += 1
        return HttpResponse.json({ id: 'p-drop' })
      }),
    )

    await abrirFormulario()
    await rellenarFormularioValido(user)
    const zonaCarga = screen.getByRole('button', { name: 'Seleccionar o arrastrar una imagen' })
    const archivo = new File(['contenido png'], 'foto.png', { type: 'image/png' })

    fireEvent.dragOver(zonaCarga, { dataTransfer: { files: [archivo] } })
    fireEvent.drop(zonaCarga, { dataTransfer: { files: [archivo] } })

    await user.click(screen.getByRole('button', { name: /^guardar$/i }))
    await esperarRuta('/seller/products')

    expect(llamadas).toEqual({ alta: 1, subida: 1 })
  })

  it('sube la imagen seleccionada después de crear el producto', async () => {
    const user = userEvent.setup()
    const llamadas = { alta: 0, subida: 0 }
    let cuerpoMultipart = ''
    let tipoContenido = ''

    server.use(
      http.post('/api/seller/products', async ({ request }) => {
        llamadas.alta += 1
        await request.json()
        return HttpResponse.json({ id: 'p-imagen' }, { status: 201 })
      }),
      http.post('/api/seller/products/p-imagen/image', async ({ request }) => {
        llamadas.subida += 1
        tipoContenido = request.headers.get('content-type') ?? ''
        cuerpoMultipart = await request.text()
        return HttpResponse.json({ id: 'p-imagen' })
      }),
    )

    await abrirFormulario()
    await rellenarFormularioValido(user)
    await user.upload(screen.getByLabelText('Archivo de imagen'), new File(['contenido png'], 'foto.png', { type: 'image/png' }))
    await user.click(screen.getByRole('button', { name: /^guardar$/i }))

    await esperarRuta('/seller/products')
    expect(llamadas).toEqual({ alta: 1, subida: 1 })
    expect(tipoContenido).toMatch(/^multipart\/form-data; boundary=/i)
    expect(cuerpoMultipart).toMatch(/Content-Disposition: form-data; name="file"; filename="[^"]+"/)
    expect(cuerpoMultipart).toContain('Content-Type: image/png')
  })

  it('permite reintentar la subida fallida sin duplicar el producto', async () => {
    const user = userEvent.setup()
    const llamadas = { alta: 0, modificacion: 0, subida: 0 }

    server.use(
      http.post('/api/seller/products', async ({ request }) => {
        llamadas.alta += 1
        await request.json()
        return HttpResponse.json({ id: 'p-reintento' }, { status: 201 })
      }),
      http.put('/api/seller/products/p-reintento', async ({ request }) => {
        llamadas.modificacion += 1
        await request.json()
        return HttpResponse.json({ id: 'p-reintento' })
      }),
      http.post('/api/seller/products/p-reintento/image', async () => {
        llamadas.subida += 1
        if (llamadas.subida === 1) {
          return HttpResponse.json({ code: 'IMAGE_NOT_SAFE' }, { status: 400 })
        }
        return HttpResponse.json({ id: 'p-reintento' })
      }),
    )

    await abrirFormulario()
    await rellenarFormularioValido(user)
    await user.upload(
      screen.getByLabelText('Archivo de imagen'),
      new File(['contenido png'], 'foto.png', { type: 'image/png' }),
    )

    await user.click(screen.getByRole('button', { name: /^guardar$/i }))
    expect(await screen.findByText(/el producto se ha guardado, pero no se ha podido subir la imagen/i)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /^guardar$/i }))
    await esperarRuta('/seller/products')

    expect(llamadas).toEqual({ alta: 1, modificacion: 1, subida: 2 })
  })
})
