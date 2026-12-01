import '@testing-library/jest-dom/vitest'
import { afterAll, afterEach, beforeAll, beforeEach, expect, vi } from 'vitest'
import { cleanup, configure } from '@testing-library/react'
import { resetAddressesMock } from '../mocks/addressesHandlers'
import { resetAlertsMock } from '../mocks/alertsHandlers'
import { resetAdminCategoriesMock } from '../mocks/adminCategoriesHandlers'
import { resetAdminSellersMock } from '../mocks/adminSellersHandlers'
import { resetAdminsMock } from '../mocks/adminsHandlers'
import { resetAuthMock } from '../mocks/authHandlers'
import { resetCartMock } from '../mocks/cartHandlers'
import { resetIncidentsMock } from '../mocks/incidentsHandlers'
import { resetOrdersMock } from '../mocks/ordersHandlers'
import { resetPaymentMethodsMock } from '../mocks/paymentMethodsHandlers'
import { resetPreferencesMock } from '../mocks/preferencesHandlers'
import { resetProductsMock } from '../mocks/productsHandlers'
import { resetProfileMock } from '../mocks/profileHandlers'
import { resetReviewsMock } from '../mocks/reviewsHandlers'
import { resetUsersMock } from '../mocks/usersHandlers'
import { resetWishlistMock } from '../mocks/wishlistHandlers'
import { server } from '../mocks/server'
import { resetSecurityMock } from '../mocks/securityHandlers'

// Las esperas de Testing Library (findBy*, waitFor) aguantan 3 s y no 1 s: al ejecutar toda la batería a la vez, la
// máquina va cargada y algunas cargas (una ficha, una lista tras guardar) podían pasarse del segundo y fallar al azar
// aunque el código estuviera bien. Un test que falla de verdad tarda un poco más en avisar.
configure({ asyncUtilTimeout: 3000 })

class ResizeObserverStub {
  observe = vi.fn()
  unobserve = vi.fn()
  disconnect = vi.fn()
}

// jsdom no trae IntersectionObserver: por defecto no avisa nunca (la vista de productos cargaría solo la primera
// página). Los tests del scroll infinito ponen uno propio que dispara a mano.
class IntersectionObserverStub {
  observe = vi.fn()
  unobserve = vi.fn()
  disconnect = vi.fn()
}

beforeAll(() => {
  vi.stubGlobal('ResizeObserver', ResizeObserverStub)
  vi.stubGlobal('IntersectionObserver', IntersectionObserverStub)
  server.listen({ onUnhandledRequest: 'error' })
})

// Peticiones sin handler del test en curso: MSW solo las escribe en la consola, así que se comprueban al terminar
// para que no pasen desapercibidas.
let sinHandler = []

beforeEach(() => {
  sinHandler = []
  server.events.on('request:unhandled', ({ request }) => sinHandler.push(`${request.method} ${request.url}`))
})

afterEach(() => {
  cleanup()
  server.events.removeAllListeners()
  server.resetHandlers()
  vi.restoreAllMocks()
  window.localStorage.clear()
  window.sessionStorage.clear()
  document.cookie = 'XSRF-TOKEN=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/'
  resetAuthMock()
  resetCartMock()
  resetIncidentsMock()
  resetOrdersMock()
  resetPaymentMethodsMock()
  resetPreferencesMock()
  resetAlertsMock()
  resetAddressesMock()
  resetAdminCategoriesMock()
  resetAdminSellersMock()
  resetAdminsMock()
  resetProductsMock()
  resetProfileMock()
  resetReviewsMock()
  resetUsersMock()
  resetWishlistMock()
  resetSecurityMock()
  expect(sinHandler, 'peticiones sin handler de MSW').toEqual([])
})

afterAll(() => {
  server.close()
  vi.unstubAllGlobals()
})
