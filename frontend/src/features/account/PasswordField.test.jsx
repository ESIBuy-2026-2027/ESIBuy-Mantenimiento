import { describe, it, expect, vi } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { FluentProvider, webLightTheme } from '@fluentui/react-components'
import { PasswordField, PasswordRequirements } from './PasswordField'

function renderConTema(ui) {
  return render(<FluentProvider theme={webLightTheme}>{ui}</FluentProvider>)
}

describe('PasswordField', () => {
  it('passwordField_alRenderizar_esObligatorioYOcultaElTexto', () => {
    renderConTema(<PasswordField label="Password" value="secreto" onChange={vi.fn()} maxLength={64} />)

    const campo = screen.getByLabelText(/^password/i)
    expect(campo).toBeRequired()
    expect(campo).toHaveAttribute('type', 'password')
    expect(campo).toHaveAttribute('maxlength', '64')
    expect(campo).toHaveValue('secreto')
  })

  it('passwordField_alPulsarElOjo_alternaEntreMostrarYOcultar', async () => {
    const user = userEvent.setup()
    renderConTema(<PasswordField label="Repetir password" value="" onChange={vi.fn()} />)
    const campo = screen.getByLabelText(/^repetir password/i)

    await user.click(screen.getByRole('button', { name: /^mostrar repetir password$/i }))
    expect(campo).toHaveAttribute('type', 'text')

    await user.click(screen.getByRole('button', { name: /^ocultar repetir password$/i }))
    expect(campo).toHaveAttribute('type', 'password')
  })

  it('passwordField_alEscribir_avisaDelCambio', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    renderConTema(<PasswordField label="Password" value="" onChange={onChange} />)

    await user.type(screen.getByLabelText(/^password/i), 'a')

    expect(onChange).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ value: 'a' }))
  })

  it('passwordField_conError_muestraElMensaje', () => {
    renderConTema(<PasswordField label="Password" value="" onChange={vi.fn()} error="Este campo es obligatorio" />)

    expect(screen.getByText('Este campo es obligatorio')).toBeInTheDocument()
  })

  it('HU1-CP27: con bloquearPegado no deja pegar texto en el campo', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    renderConTema(<PasswordField label="Password" value="" onChange={onChange} bloquearPegado />)

    await user.click(screen.getByLabelText(/^password/i))
    await user.paste('Password123!')

    expect(onChange).not.toHaveBeenCalled()
  })

  it('HU1-CP27: con bloquearPegado tampoco deja copiar, cortar ni soltar texto arrastrado en el campo', () => {
    renderConTema(<PasswordField label="Password" value="Password123!" onChange={vi.fn()} bloquearPegado />)
    const campo = screen.getByLabelText(/^password/i)

    // fireEvent devuelve false cuando el evento se ha cancelado
    expect(fireEvent.copy(campo)).toBe(false)
    expect(fireEvent.cut(campo)).toBe(false)
    expect(fireEvent.drop(campo, { dataTransfer: { getData: () => 'Password123!' } })).toBe(false)
  })

  it('HU1-CP27: con el password visible sigue sin dejar copiarlo', async () => {
    const user = userEvent.setup()
    renderConTema(<PasswordField label="Password" value="Password123!" onChange={vi.fn()} bloquearPegado />)

    await user.click(screen.getByRole('button', { name: /^mostrar password$/i }))

    expect(fireEvent.copy(screen.getByLabelText(/^password/i))).toBe(false)
  })

  it('HU1-CP27: sin bloquearPegado ni bloquearCopia (el campo sin restricciones) se puede pegar', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    renderConTema(<PasswordField label="Password" value="" onChange={onChange} />)

    await user.click(screen.getByLabelText(/^password/i))
    await user.paste('Password123!')

    expect(onChange).toHaveBeenCalled()
  })
})

describe('PasswordField (HU2, R9): bloquearCopia', () => {
  it('HU2-CP30: con bloquearCopia no deja copiar ni cortar la contraseña', () => {
    renderConTema(<PasswordField label="Contraseña" value="Password123!" onChange={vi.fn()} bloquearCopia />)
    const campo = screen.getByLabelText(/^contraseña/i)

    // fireEvent devuelve false cuando el evento se ha cancelado
    expect(fireEvent.copy(campo)).toBe(false)
    expect(fireEvent.cut(campo)).toBe(false)
  })

  it('HU2-CP30: con bloquearCopia sigue sin dejar copiarla ni cortarla con la contraseña visible', async () => {
    const user = userEvent.setup()
    renderConTema(<PasswordField label="Contraseña" value="Password123!" onChange={vi.fn()} bloquearCopia />)

    await user.click(screen.getByRole('button', { name: /^mostrar contraseña$/i }))
    const campo = screen.getByLabelText(/^contraseña/i)

    expect(campo).toHaveAttribute('type', 'text')
    expect(fireEvent.copy(campo)).toBe(false)
    expect(fireEvent.cut(campo)).toBe(false)
  })

  it('HU2-CP30: con bloquearCopia sí deja pegar (gestores de contraseñas) y soltar texto', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    renderConTema(<PasswordField label="Contraseña" value="" onChange={onChange} bloquearCopia />)
    const campo = screen.getByLabelText(/^contraseña/i)

    await user.click(campo)
    await user.paste('Password123!')

    expect(onChange).toHaveBeenCalled()
    expect(fireEvent.drop(campo, { dataTransfer: { getData: () => 'Password123!' } })).toBe(true)
  })

  it('HU2-CP30: con bloquearCopia se puede escribir a mano', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    renderConTema(<PasswordField label="Contraseña" value="" onChange={onChange} bloquearCopia />)

    await user.type(screen.getByLabelText(/^contraseña/i), 'a')

    expect(onChange).toHaveBeenCalled()
  })

  it('HU2-CP30: sin ninguna de las dos propiedades se puede copiar y cortar', () => {
    renderConTema(<PasswordField label="Contraseña" value="Password123!" onChange={vi.fn()} />)
    const campo = screen.getByLabelText(/^contraseña/i)

    expect(fireEvent.copy(campo)).toBe(true)
    expect(fireEvent.cut(campo)).toBe(true)
  })
})

describe('PasswordRequirements', () => {
  const lista = () => within(screen.getByRole('list', { name: /requisitos de la contraseña/i }))
  const cumplidos = () => lista().queryAllByRole('img', { name: 'Cumplido' })
  const pendientes = () => lista().queryAllByText('Pendiente')

  it('passwordRequirements_sinPassword_muestraLosCincoRequisitosPendientes', () => {
    renderConTema(<PasswordRequirements password="" />)

    expect(screen.getAllByRole('listitem')).toHaveLength(5)
    expect(pendientes()).toHaveLength(5)
    expect(cumplidos()).toHaveLength(0)
  })

  it('passwordRequirements_conPasswordQueLosCumpleTodos_losMarcaTodosComoCumplidos', () => {
    renderConTema(<PasswordRequirements password="Password123!" />)

    expect(cumplidos()).toHaveLength(5)
    expect(pendientes()).toHaveLength(0)
  })

  it('passwordRequirements_conPasswordParcial_soloMarcaLosQueCumple', () => {
    renderConTema(<PasswordRequirements password="abcdefgh" />)

    const requisito = (texto) => within(screen.getByText(texto).closest('li'))
    for (const texto of ['Al menos 8 caracteres', 'Una minúscula']) {
      expect(requisito(texto).getByRole('img', { name: 'Cumplido' })).toBeInTheDocument()
      expect(requisito(texto).queryByText('Pendiente')).not.toBeInTheDocument()
    }
    for (const texto of ['Una mayúscula', 'Un número', 'Un símbolo']) {
      expect(requisito(texto).getByText('Pendiente')).toBeInTheDocument()
      expect(requisito(texto).queryByRole('img', { name: 'Cumplido' })).not.toBeInTheDocument()
    }
    expect(cumplidos()).toHaveLength(2)
    expect(pendientes()).toHaveLength(3)
  })
})
