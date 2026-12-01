import { describe, expect, it } from 'vitest'
import { haceCuanto, textoSinLeer } from './alertsText'

// Textos de las alertas. PENDIENTE DE CONFIRMAR CON EL EQUIPO: caso HU530-CP36, propuesto.
const AHORA = new Date('2026-11-26T12:00:00Z')
const antes = (ms) => new Date(AHORA.getTime() - ms).toISOString()
const MINUTO = 60 * 1000
const HORA = 60 * MINUTO
const DIA = 24 * HORA

describe('alertsText', () => {
  it('HU530-CP36: el desplegable dice cuándo llegó cada alerta: ahora, hace unos minutos u horas, ayer o hace unos días', () => {
    expect(haceCuanto(antes(30 * 1000), AHORA)).toBe('Ahora')
    expect(haceCuanto(antes(5 * MINUTO), AHORA)).toBe('Hace 5 min')
    expect(haceCuanto(antes(2 * HORA), AHORA)).toBe('Hace 2 h')
    expect(haceCuanto(antes(DIA + HORA), AHORA)).toBe('Ayer')
    expect(haceCuanto(antes(3 * DIA), AHORA)).toBe('Hace 3 días')
  })

  it('HU530-CP36: pasada una semana, da la fecha', () => {
    expect(haceCuanto('2026-11-10T09:00:00Z', AHORA)).toBe('10/11/2026')
  })

  it('HU530-CP36: cuenta las alertas sin leer en singular o plural', () => {
    expect(textoSinLeer(1)).toBe('Tienes 1 alerta sin leer')
    expect(textoSinLeer(3)).toBe('Tienes 3 alertas sin leer')
  })
})
