import { act, render, screen, waitFor, within } from '@testing-library/react'
import { vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { FluentProvider, webLightTheme } from '@fluentui/react-components'

export function renderWithProviders(ui, { route = '/' } = {}) {
  return render(
    <FluentProvider theme={webLightTheme}>
      <MemoryRouter initialEntries={[route]}>
        {ui}
      </MemoryRouter>
    </FluentProvider>
  )
}

// Espía las peticiones que salen desde este momento. La interfaz llama a fetch en el acto, así que «no se ha enviado
// nada» se comprueba sin depender de lo que tarde en recibirlo el servidor simulado. setup.js lo restaura al acabar.
export const espiarFetch = () => vi.spyOn(globalThis, 'fetch')

// Espera a que respondan todas las peticiones espiadas (también las que salen al recibir otra) y a que la interfaz
// pinte el resultado. Sirve para comprobar que algo sigue sin estar cuando ya ha llegado todo.
export async function peticionesAtendidas(espia) {
  await act(async () => {
    let atendidas = -1
    while (atendidas !== espia.mock.results.length) {
      atendidas = espia.mock.results.length
      await Promise.allSettled(espia.mock.results.map(({ value }) => value))
      await new Promise((resolver) => setTimeout(resolver, 0))
    }
  })
}

// Retiene una respuesta del servidor simulado hasta que el test la suelta, para observar el estado intermedio (una
// carga, un envío en curso) sin depender de cuánto tarde la máquina.
export function retener() {
  let soltar
  const espera = new Promise((resolver) => {
    soltar = resolver
  })
  return { espera, soltar }
}

// Localiza un diálogo abierto por su título. Buscarlo por rol y nombre accesible recorre toda la página y, con la
// máquina cargada, tardaba más que la espera (además, Fluent lo marca un momento como oculto al abrirlo).
export async function dialogoTitulado(titulo) {
  const encabezado = await screen.findByText(titulo, { selector: 'h2' })
  return encabezado.closest('[role="dialog"], [role="alertdialog"]')
}

// Elige una categoría en el desplegable (CategoryCombobox). Las opciones se abren en un portal,
// así que se buscan en toda la pantalla aunque el desplegable esté dentro de un diálogo.
export async function elegirCategoria(user, nombre, { campo = /categoría/i, dentro } = {}) {
  const zona = dentro ? within(dentro) : screen
  // El listado puede terminar de cargar después de que la página ya haya mostrado su cabecera.
  // Esperamos a que aparezca el filtro, tanto si Fluent UI lo expone como combobox como si es botón.
  const selector = await waitFor(() => {
    const combobox = zona.queryByRole('combobox', { name: campo })
    const dropdown = zona.queryByRole('button', { name: campo })
    if (!combobox && !dropdown) throw new Error('No se ha renderizado el selector de categoría')
    return combobox ?? dropdown
  })
  await user.click(selector)
  await user.click(await screen.findByRole('option', { name: nombre }))
}

// jsdom no tiene matchMedia, así que en los tests la aplicación se ve como en escritorio. Esto simula una pantalla de
// móvil (las consultas de max-width se cumplen) hasta que se llama a la función que devuelve.
export function simularMovil() {
  const original = window.matchMedia
  window.matchMedia = (consulta) => ({
    matches: consulta.includes('max-width'),
    media: consulta,
    addEventListener: () => {},
    removeEventListener: () => {},
  })
  return () => {
    window.matchMedia = original
  }
}
