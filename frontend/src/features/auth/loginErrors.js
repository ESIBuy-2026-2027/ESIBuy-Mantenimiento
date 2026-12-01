import { ApiError } from '../../api/client'

const MESSAGES = {
  generic: 'No se ha podido iniciar sesión. Revisa tus datos e inténtalo de nuevo.',
  code: 'El código no es válido o ha caducado.',
  authenticatorCode: 'El código de Microsoft Authenticator no es válido o ha caducado.',
  blocked: 'Esta cuenta está bloqueada. Contacta con un administrador.',
  tooManyAttempts: 'Demasiados intentos. Espera antes de volver a intentarlo.',
  connection: 'No se ha podido conectar con el servidor. Inténtalo de nuevo más tarde.',
}

const STEP_MESSAGES = {
  credentials: MESSAGES.generic,
  emailCode: MESSAGES.code,
  authenticator: MESSAGES.authenticatorCode,
  enrollAuthenticator: MESSAGES.authenticatorCode,
}

function describirEspera(segundos) {
  if (!Number.isFinite(segundos) || segundos <= 0) return null
  if (segundos < 60) {
    const cantidad = Math.ceil(segundos)
    return ` ${cantidad} ${cantidad === 1 ? 'segundo' : 'segundos'}`
  }
  if (segundos < 3600) {
    const cantidad = Math.ceil(segundos / 60)
    return ` ${cantidad} ${cantidad === 1 ? 'minuto' : 'minutos'}`
  }
  const cantidad = Math.ceil(segundos / 3600)
  return ` ${cantidad} ${cantidad === 1 ? 'hora' : 'horas'}`
}

export function getLoginErrorMessage(error, step) {
  if (!(error instanceof ApiError) || error.status >= 500) {
    return MESSAGES.connection
  }
  if (error.status === 429) {
    const espera = describirEspera(error.retryAfter)
    return espera
      ? `Demasiados intentos. Vuelve a intentarlo dentro de${espera}.`
      : MESSAGES.tooManyAttempts
  }
  // Cuenta bloqueada por un administrador (antes "desactivada"): se rechaza antes del código del correo.
  if (error.status === 403 && error.code === 'ACCOUNT_BLOCKED') {
    return MESSAGES.blocked
  }
  return STEP_MESSAGES[step] ?? MESSAGES.generic
}
