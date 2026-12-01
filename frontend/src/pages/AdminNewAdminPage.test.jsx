import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest'
import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { server } from '../mocks/server'
import { abrirSesionPorApi, renderApp } from '../test/renderApp'
import { espiarFetch } from '../test/utils'

const RUTA = '/admin/admins/new'

beforeEach(() => {
  Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', { configurable: true, value: vi.fn() })
})

// jsdom no trae scrollIntoView: se deja como estaba
afterEach(() => {
  delete HTMLElement.prototype.scrollIntoView
  vi.useRealTimers()
})

async function abrirFormulario() {
  await abrirSesionPorApi('admin@esibuy.test')
  renderApp(RUTA)
  await screen.findByRole('heading', { level: 1, name: /nuevo administrador/i })
}

async function rellenarFormularioValido(user, { email = 'nora@esibuy.test' } = {}) {
  await user.type(screen.getByLabelText(/^nombre/i), 'Nora')
  await user.type(screen.getByLabelText(/apellidos/i), 'Díaz Ruiz')
  await user.type(screen.getByLabelText(/correo electrónico/i), email)
  await user.type(screen.getByLabelText(/^contraseña/i), 'Password123!')
  await user.type(screen.getByLabelText(/^repetir contraseña/i), 'Password123!')
}

const crear = (user) => user.click(screen.getByRole('button', { name: /crear administrador/i }))

describe('AdminNewAdminPage (HU21): formulario', () => {
  it('adminNewAdminPage_alAbrirse_muestraLosCamposDelFormulario', async () => {
    await abrirFormulario()

    expect(screen.getByLabelText(/^nombre/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/apellidos/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/correo electrónico/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/sede/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/fecha de incorporación/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/^contraseña/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/^repetir contraseña/i)).toBeInTheDocument()
    expect(screen.getAllByRole('radio')).toHaveLength(3)
    expect(screen.getByRole('list', { name: /requisitos de la contraseña/i })).toBeInTheDocument()
  })

  it('adminNewAdminPage_marcaComoObligatoriosLosCamposObligatorios', async () => {
    await abrirFormulario()

    expect(screen.getByLabelText(/^nombre/i)).toBeRequired()
    expect(screen.getByLabelText(/apellidos/i)).toBeRequired()
    expect(screen.getByLabelText(/correo electrónico/i)).toBeRequired()
    expect(screen.getByLabelText(/^contraseña/i)).toBeRequired()
    expect(screen.getByLabelText(/^repetir contraseña/i)).toBeRequired()
    expect(screen.getByLabelText(/sede/i)).not.toBeRequired()
  })

  it('adminNewAdminPage_laFechaDeIncorporacionEsLaDeHoyYNoSeEdita', async () => {
    // Fecha fija (solo se simula Date), para que el resultado no dependa del día en que se ejecute
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 2, 7, 12))
    await abrirFormulario()

    const fecha = screen.getByLabelText(/fecha de incorporación/i)

    expect(fecha).toHaveValue('07/03/2026')
    expect(fecha).toHaveAttribute('readonly')
  })

  it('adminNewAdminPage_limitaLaLongitudDeLosCampos', async () => {
    await abrirFormulario()

    expect(screen.getByLabelText(/^nombre/i)).toHaveAttribute('maxlength', '30')
    expect(screen.getByLabelText(/apellidos/i)).toHaveAttribute('maxlength', '30')
    expect(screen.getByLabelText(/correo electrónico/i)).toHaveAttribute('maxlength', '100')
    expect(screen.getByLabelText(/sede/i)).toHaveAttribute('maxlength', '30')
    expect(screen.getByLabelText(/^contraseña/i)).toHaveAttribute('maxlength', '64')
    expect(screen.getByLabelText(/^repetir contraseña/i)).toHaveAttribute('maxlength', '64')
  })

  it('adminNewAdminPage_alPulsarMostrarPassword_loMuestraEnClaro', async () => {
    const user = userEvent.setup()
    await abrirFormulario()

    await user.click(screen.getByRole('button', { name: /^mostrar contraseña$/i }))

    expect(screen.getByLabelText(/^contraseña/i)).toHaveAttribute('type', 'text')
  })
})

describe('AdminNewAdminPage (HU21): validaciones', () => {
  it('adminNewAdminPage_alEnviarVacio_muestraTodosLosErroresALaVezYNoCreaNada', async () => {
    const user = userEvent.setup()
    await abrirFormulario()
    const peticiones = espiarFetch()

    await crear(user)

    expect(screen.getAllByText(/este campo es obligatorio/i)).toHaveLength(5)
    expect(peticiones).not.toHaveBeenCalled()
    expect(screen.queryByText(/administrador creado/i)).not.toBeInTheDocument()
  })

  it('adminNewAdminPage_alEnviarVacio_desplazaLaPantallaAlPrimerCampoConError', async () => {
    const user = userEvent.setup()
    await abrirFormulario()

    await crear(user)

    expect(HTMLElement.prototype.scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth', block: 'center' })
  })

  it('adminNewAdminPage_conEmailInvalido_muestraErrorDeFormato', async () => {
    const user = userEvent.setup()
    await abrirFormulario()

    await rellenarFormularioValido(user, { email: 'esto-no-es-un-email' })
    await crear(user)

    expect(screen.getByText(/introduce un correo electrónico válido/i)).toBeInTheDocument()
  })

  it('adminNewAdminPage_conPasswordQueNoCumpleLosRequisitos_muestraError', async () => {
    const user = userEvent.setup()
    await abrirFormulario()

    await rellenarFormularioValido(user)
    await user.clear(screen.getByLabelText(/^contraseña/i))
    await user.clear(screen.getByLabelText(/^repetir contraseña/i))
    await user.type(screen.getByLabelText(/^contraseña/i), 'password')
    await user.type(screen.getByLabelText(/^repetir contraseña/i), 'password')
    await crear(user)

    expect(screen.getByText(/no cumple los requisitos/i)).toBeInTheDocument()
    expect(screen.queryByText(/administrador creado/i)).not.toBeInTheDocument()
  })

  it('adminNewAdminPage_siLosPasswordsNoCoinciden_muestraError', async () => {
    const user = userEvent.setup()
    await abrirFormulario()

    await rellenarFormularioValido(user)
    await user.type(screen.getByLabelText(/^repetir contraseña/i), 'Extra')
    await crear(user)

    expect(screen.getByText(/las contraseñas no coinciden/i)).toBeInTheDocument()
  })
})

describe('AdminNewAdminPage (HU21): alta', () => {
  it('adminNewAdminPage_conDatosValidos_creaElAdministradorYMuestraConfirmacion', async () => {
    const user = userEvent.setup()
    await abrirFormulario()

    await rellenarFormularioValido(user)
    await crear(user)

    expect(await screen.findByText(/administrador creado/i)).toBeInTheDocument()
    expect(screen.getByText(/nora díaz ruiz ya puede iniciar sesión/i)).toBeInTheDocument()
  })

  it('adminNewAdminPage_siNoSeCambiaElAvatar_enviaElPrimeroPorDefecto', async () => {
    let cuerpo = null
    server.use(
      http.post('/api/admin/admins', async ({ request }) => {
        cuerpo = await request.json()
        return HttpResponse.json({ id: 'adm-1' }, { status: 201 })
      }),
    )
    const user = userEvent.setup()
    await abrirFormulario()
    await rellenarFormularioValido(user)
    expect(screen.getByRole('radio', { name: /avatar 1/i })).toBeChecked()

    await crear(user)
    await screen.findByText(/administrador creado/i)

    expect(cuerpo.avatar).toBe('avatar1')
  })

  it('adminNewAdminPage_alCrear_enviaLosDatosSinLaRepeticionDelPassword', async () => {
    let cuerpo = null
    server.use(
      http.post('/api/admin/admins', async ({ request }) => {
        cuerpo = await request.json()
        return HttpResponse.json({ id: 'adm-1' }, { status: 201 })
      }),
    )
    const user = userEvent.setup()
    await abrirFormulario()

    await rellenarFormularioValido(user)
    await user.type(screen.getByLabelText(/sede/i), 'Ciudad Real')
    await user.click(screen.getByRole('radio', { name: /avatar 2/i }))
    await crear(user)

    await screen.findByText(/administrador creado/i)
    expect(cuerpo).toEqual({
      nombre: 'Nora',
      apellidos: 'Díaz Ruiz',
      email: 'nora@esibuy.test',
      sede: 'Ciudad Real',
      avatar: 'avatar2',
      password: 'Password123!',
    })
  })

  it('adminNewAdminPage_conEmailYaRegistrado_muestraErrorEnElEmail', async () => {
    const user = userEvent.setup()
    await abrirFormulario()

    await rellenarFormularioValido(user, { email: 'cliente@esibuy.test' })
    await crear(user)

    expect(await screen.findByText(/este correo electrónico ya está registrado/i)).toBeInTheDocument()
    expect(screen.queryByText(/administrador creado/i)).not.toBeInTheDocument()
  })

  it('adminNewAdminPage_conErrorDeServidor_desplazaLaPantallaAlMensajeGeneral', async () => {
    server.use(
      http.post('/api/admin/admins', () => HttpResponse.json({ message: 'MongoTimeoutException' }, { status: 500 })),
    )
    const user = userEvent.setup()
    await abrirFormulario()

    await rellenarFormularioValido(user)
    await crear(user)

    expect(await screen.findByText(/no se ha podido crear el administrador/i)).toBeInTheDocument()
    expect(HTMLElement.prototype.scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth', block: 'center' })
  })

  it('adminNewAdminPage_conErrorDeServidor_muestraMensajeGenerico', async () => {
    server.use(
      http.post('/api/admin/admins', () => HttpResponse.json({ message: 'MongoTimeoutException' }, { status: 500 })),
    )
    const user = userEvent.setup()
    await abrirFormulario()

    await rellenarFormularioValido(user)
    await crear(user)

    expect(await screen.findByText(/no se ha podido crear el administrador/i)).toBeInTheDocument()
    expect(screen.queryByText(/mongotimeout/i)).not.toBeInTheDocument()
  })

  it('adminNewAdminPage_trasCrear_elNuevoAdministradorApareceEnElListado', async () => {
    const user = userEvent.setup()
    await abrirFormulario()

    await rellenarFormularioValido(user)
    await crear(user)
    await user.click(await screen.findByRole('link', { name: /ver administradores/i }))

    expect(await screen.findByRole('heading', { level: 1, name: /^administradores$/i })).toBeInTheDocument()
    expect(await screen.findByText('nora@esibuy.test')).toBeInTheDocument()
  })

  it('adminNewAdminPage_alPulsarCrearOtro_muestraElFormularioVacio', async () => {
    const user = userEvent.setup()
    await abrirFormulario()

    await rellenarFormularioValido(user)
    await crear(user)
    await user.click(await screen.findByRole('button', { name: /crear otro administrador/i }))

    expect(screen.getByLabelText(/^nombre/i)).toHaveValue('')
    expect(screen.getByLabelText(/correo electrónico/i)).toHaveValue('')
  })
})

describe('AdminNewAdminPage (HU21): acceso', () => {
  it('adminNewAdminPage_alPulsarVolver_vuelveAlListadoDeAdministradores', async () => {
    const user = userEvent.setup()
    await abrirFormulario()

    await user.click(screen.getByRole('link', { name: /volver a administradores/i }))

    await waitFor(() => expect(screen.getByTestId('ruta-actual')).toHaveTextContent(/^\/admin\/admins$/))
  })

  it('adminNewAdminPage_sinSesion_redirigeAlLogin', async () => {
    renderApp(RUTA)

    await waitFor(() => expect(screen.getByTestId('ruta-actual')).toHaveTextContent(/^\/login$/))
  })

  it('adminNewAdminPage_conSesionDeVendedor_noMuestraElFormulario', async () => {
    await abrirSesionPorApi('vendedor@esibuy.test')
    renderApp(RUTA)

    await waitFor(() => expect(screen.getByTestId('ruta-actual')).toHaveTextContent(/^\/seller\/products$/))
    expect(screen.queryByRole('heading', { name: /nuevo administrador/i })).not.toBeInTheDocument()
  })

  it('adminNewAdminPage_losAvataresSonLosMismosQueEnElRegistro', async () => {
    await abrirFormulario()

    const avatares = within(screen.getByRole('radiogroup'))
    expect(avatares.getByRole('radio', { name: /avatar 1/i })).toBeChecked()
    expect(avatares.getByRole('radio', { name: /avatar 3/i })).toBeInTheDocument()
  })

  // Fallos de la demo del Sprint 1: el backend indica con un code qué dato rechaza (PR #104)
  it('HU21-CP19: una contraseña rechazada por el backend se marca en su campo', async () => {
    server.use(
      http.post('/api/admin/admins', () => HttpResponse.json(
        { mensaje: 'Datos de registro no válidos', code: 'PASSWORD_CONTAINS_PERSONAL_DATA' },
        { status: 400 },
      )),
    )
    const user = userEvent.setup()
    await abrirFormulario()

    await rellenarFormularioValido(user)
    await crear(user)

    expect(await screen.findByText('La contraseña no puede contener tu nombre, tus apellidos ni tu correo electrónico'))
      .toBeInTheDocument()
    expect(screen.queryByText(/no se ha podido crear el administrador/i)).not.toBeInTheDocument()
  })
})

// R9 de la revisión del Sprint 1: la contraseña de la cuenta nueva se escribe a mano, como en el registro
describe('AdminNewAdminPage (HU21, R9): la contraseña solo se escribe a mano', () => {
  it('HU21-CP20: ni el password ni su repetición se pueden pegar', async () => {
    const user = userEvent.setup()
    await abrirFormulario()

    await user.click(screen.getByLabelText(/^contraseña/i))
    await user.paste('Password123!')
    await user.click(screen.getByLabelText(/^repetir contraseña/i))
    await user.paste('Password123!')

    expect(screen.getByLabelText(/^contraseña/i)).toHaveValue('')
    expect(screen.getByLabelText(/^repetir contraseña/i)).toHaveValue('')
  })

  it('HU21-CP20: ni el password ni su repetición se pueden copiar o cortar, tampoco con el password visible', async () => {
    const user = userEvent.setup()
    await abrirFormulario()
    await rellenarFormularioValido(user)

    await user.click(screen.getAllByRole('button', { name: /^mostrar contraseña$/i })[0])

    for (const campo of [screen.getByLabelText(/^contraseña/i), screen.getByLabelText(/^repetir contraseña/i)]) {
      // fireEvent devuelve false cuando el evento se ha cancelado
      expect(fireEvent.copy(campo)).toBe(false)
      expect(fireEvent.cut(campo)).toBe(false)
    }
  })

  it('HU21-CP20: escribiendo el password a mano en los dos campos el administrador se sigue creando', async () => {
    const user = userEvent.setup()
    await abrirFormulario()

    await rellenarFormularioValido(user)
    await crear(user)

    expect(await screen.findByText(/administrador creado/i)).toBeInTheDocument()
  })
})
