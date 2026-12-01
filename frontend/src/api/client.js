import { Capacitor } from '@capacitor/core';

const BASE_URL = import.meta.env.VITE_API_URL ?? ''

// `code` identifica el error y `detail` es el mensaje del servidor, si lo trae (por ejemplo, qué producto se ha quedado
// sin stock).
export class ApiError extends Error {
  constructor(status, message, code = null, detail = null, retryAfter = null) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.detail = detail
    this.retryAfter = retryAfter
  }
}

async function readErrorBody(response) {
  try {
    const data = await response.json()
    return {
      code: typeof data?.code === 'string' ? data.code : null,
      detail: typeof data?.mensaje === 'string' ? data.mensaje : null,
    }
  } catch {
    return { code: null, detail: null }
  }
}

// Protección CSRF (T230, D4): el backend deja el token en la cookie XSRF-TOKEN (legible desde
// JavaScript, a diferencia de la de sesión) y espera recibirlo en esta cabecera en cada petición que
// cambia datos. Una web maliciosa no puede leer las cookies de ESIBuy, así que no puede copiarlo.
const COOKIE_CSRF = 'XSRF-TOKEN'
const CABECERA_CSRF = 'X-XSRF-TOKEN'
const METODOS_SIN_CSRF = new Set(['GET', 'HEAD', 'OPTIONS'])

function leerTokenCsrf() {
  const cookie = document.cookie
    .split('; ')
    .find((par) => par.startsWith(`${COOKIE_CSRF}=`))
  return cookie ? decodeURIComponent(cookie.slice(COOKIE_CSRF.length + 1)) : null
}

// Primera petición que cambia datos sin la cookie del token (p. ej. el primer login, si la petición a /api/auth/me
// al abrir la página no llegó a dejarla porque el backend de Render estaba dormido): sin token el backend responde 403
// y el login lo mostraba como datos incorrectos. Se pide antes el token con un GET, cuya respuesta (aunque sea un 401)
// deja la cookie. Ese 401 no es una sesión caducada, así que no pasa por avisoDe401. Si falla, la petición sale igual.
const RUTA_TOKEN_CSRF = '/api/auth/me'

async function asegurarTokenCsrf(method) {
  if (METODOS_SIN_CSRF.has(method) || leerTokenCsrf()) return
  await fetch(new URL(`${BASE_URL}${RUTA_TOKEN_CSRF}`, window.location.origin), { credentials: 'include' }).catch(
    () => null,
  )
}

function construirCabeceras(method, body) {
  const headers = {}
  const esFormData = typeof FormData !== 'undefined' && body instanceof FormData
  if (body && !esFormData) {
    headers['Content-Type'] = 'application/json'
  }
  const tokenCsrf = METODOS_SIN_CSRF.has(method) ? null : leerTokenCsrf()
  if (tokenCsrf) {
    headers[CABECERA_CSRF] = tokenCsrf
  }
  if (Capacitor.isNativePlatform()) {
    headers['X-App-Client'] = 'esibuy-mobile';
  }
  return Object.keys(headers).length > 0 ? headers : undefined
}

// Sesión caducada (HU43): el servidor cierra la sesión tras un tiempo sin actividad y responde 401 a la siguiente
// petición. Quien escucha (AuthProvider) cierra entonces la sesión del navegador. Devuelve cómo dejar de escuchar.
let avisoDe401 = null

export function onUnauthorized(handler) {
  avisoDe401 = handler
  return () => {
    if (avisoDe401 === handler) avisoDe401 = null
  }
}

export async function request(path, { method = 'GET', body } = {}) {
  const url = new URL(`${BASE_URL}${path}`, window.location.origin)
  await asegurarTokenCsrf(method)

  const esFormData = typeof FormData !== 'undefined' && body instanceof FormData

  let cuerpoPeticion

  if (body) {
    if (esFormData) {
      cuerpoPeticion = body
    } else {
      cuerpoPeticion = JSON.stringify(body)
    }
  }

  const response = await fetch(url, {
    method,
    credentials: 'include',
    headers: construirCabeceras(method, body),
    body: cuerpoPeticion,
  })

  if (!response.ok) {
    if (response.status === 401) avisoDe401?.()
    const { code, detail } = await readErrorBody(response)
    const retryAfterHeader = response.headers.get('Retry-After')
    const retryAfter = retryAfterHeader && /^\d+$/.test(retryAfterHeader) ? Number(retryAfterHeader) : null
    throw new ApiError(response.status, `Error ${response.status} en ${method} ${path}`, code, detail, retryAfter)
  }

  // Una respuesta sin cuerpo (204, o un 201 como el del registro) no es un error: devuelve null
  const texto = await response.text()
  return texto ? JSON.parse(texto) : null
}


