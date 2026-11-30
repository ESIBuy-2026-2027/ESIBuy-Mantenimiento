import { describe, it, expect } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { server } from '../mocks/server'
import { abrirSesionPorApi, renderApp } from '../test/renderApp'

const RUTA = '/admin/admins'

async function abrirListado() {
  await abrirSesionPorApi('admin@esibuy.test')
  renderApp(RUTA)
  await screen.findByRole('heading', { level: 1, name: /^administradores$/i })
}

describe('AdminAdminsPage (HU21)', () => {
  it('adminAdminsPage_alAbrirse_muestraSoloLosAdministradores', async () => {
    await abrirListado()

    const tabla = await screen.findByRole('table')
    const filas = within(tabla).getAllByRole('row').slice(1)

    expect(filas).toHaveLength(4)
    expect(within(tabla).getByText('ana.lopez@esibuy.test')).toBeInTheDocument()
    expect(within(tabla).getByText('diego.delgado@esibuy.test')).toBeInTheDocument()
    expect(within(tabla).getByText('admin@esibuy.test')).toBeInTheDocument()
    expect(within(tabla).getByText('manuel.esteve@esibuy.test')).toBeInTheDocument()
    filas.forEach((fila) => expect(within(fila).getByText('Administrador')).toBeInTheDocument())
  })

  it('adminAdminsPage_pideAlBackendSoloElRolAdministrador', async () => {
    const roles = []
    server.use(
      http.get('/api/admin/usuarios', ({ request }) => {
        roles.push(new URL(request.url).searchParams.get('role'))
        return HttpResponse.json({ items: [], page: 1, size: 10, totalItems: 0, totalPages: 0 })
      }),
    )

    await abrirListado()

    // La página pide el listado y, aparte, cuántos administradores activos hay: ninguna de las dos pide otro rol
    await waitFor(() => expect(roles.length).toBeGreaterThanOrEqual(2))
    expect(new Set(roles)).toEqual(new Set(['ADMINISTRADOR']))
  })

  it('adminAdminsPage_alPulsarCrearAdministrador_abreElFormularioDeAlta', async () => {
    const user = userEvent.setup()
    await abrirListado()

    await user.click(screen.getByRole('link', { name: /crear administrador/i }))

    expect(await screen.findByRole('heading', { level: 1, name: /nuevo administrador/i })).toBeInTheDocument()
    expect(screen.getByTestId('ruta-actual')).toHaveTextContent(/^\/admin\/admins\/new$/)
  })

  it('adminAdminsPage_alPulsarVolverAlPanel_vuelveAlPanelDeControl', async () => {
    const user = userEvent.setup()
    await abrirListado()

    await user.click(screen.getByRole('link', { name: /volver al panel/i }))

    await waitFor(() => expect(screen.getByTestId('ruta-actual')).toHaveTextContent(/^\/admin$/))
  })

  it('adminAdminsPage_conErrorDeServidor_muestraMensajeYPermiteReintentar', async () => {
    server.use(http.get('/api/admin/usuarios', () => new HttpResponse(null, { status: 500 }), { once: true }))
    const user = userEvent.setup()
    await abrirListado()

    expect(await screen.findByText(/no se ha podido cargar el listado de administradores/i)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /reintentar/i }))

    expect(await screen.findByText('ana.lopez@esibuy.test')).toBeInTheDocument()
  })

  it('adminAdminsPage_sinSesion_redirigeAlLogin', async () => {
    renderApp(RUTA)

    await waitFor(() => expect(screen.getByTestId('ruta-actual')).toHaveTextContent(/^\/login$/))
  })

  it('adminAdminsPage_conSesionDeCliente_noMuestraElListado', async () => {
    await abrirSesionPorApi('cliente@esibuy.test')
    renderApp(RUTA)

    await waitFor(() => expect(screen.getByTestId('ruta-actual')).toHaveTextContent(/^\/products$/))
    expect(screen.queryByRole('heading', { name: /^administradores$/i })).not.toBeInTheDocument()
  })


  it('adminAdminsPage_laFilaDelAdministradorEnSesion_noPermiteBloquearse', async () => {
    await abrirListado()

    expect(await screen.findByRole('button', { name: 'Bloquear a Ada Admin' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Eliminar a Ada Admin' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Bloquear a Ana López García' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Eliminar a Ana López García' })).toBeEnabled()
  })

  it('adminAdminsPage_alDesbloquearUnAdministradorDesdeLaTabla_elListadoLoMuestraActivo', async () => {
    const user = userEvent.setup()
    await abrirListado()

    await user.click(await screen.findByRole('button', { name: 'Desbloquear a Diego Delgado Iglesias' }))
    const pregunta = await screen.findByText(/seguro que quieres desbloquear a diego delgado iglesias/i)
    await user.click(within(pregunta.closest('[role="alertdialog"]')).getByText('Desbloquear', { selector: 'button' }))

    expect(await screen.findByText('Diego Delgado Iglesias ya está activo y puede usar la plataforma.', {}, { timeout: 3000 })).toBeInTheDocument()
    const fila = () => screen.getByText('diego.delgado@esibuy.test').closest('tr')
    await waitFor(() => expect(within(fila()).getByText('Activo')).toBeInTheDocument(), { timeout: 3000 })
  })

  it('adminAdminsPage_siSoloQuedaUnAdministradorActivo_noSePuedeBloquearNiEliminar', async () => {
    server.use(
      http.get('/api/admin/usuarios', ({ request }) => {
        if (new URL(request.url).searchParams.get('status') !== 'ACTIVO') return undefined
        return HttpResponse.json({
          items: [{ id: 'usr-1', nombre: 'Ana', apellidos: 'López García', rol: 'ADMINISTRADOR', estado: 'ACTIVO' }],
          page: 1,
          size: 1,
          totalItems: 1,
          totalPages: 1,
        })
      }),
    )
    await abrirListado()

    await waitFor(() => expect(screen.getByRole('button', { name: 'Bloquear a Ana López García' })).toBeDisabled(), { timeout: 3000 })
    expect(screen.getByRole('button', { name: 'Eliminar a Ana López García' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Editar a Ana López García' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Ver información de Ana López García' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Bloquear a Manuel Esteve Pons' })).toBeEnabled()
  })
})
