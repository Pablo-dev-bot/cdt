import { describe, expect, it } from 'vitest'
import { proyectarAhorro } from '../projections'
import { compararBancos, mesParaMeta } from '../simulator'
import { makeBank } from './fixtures'

const escenario = {
  monto: 1_000_000,
  plazoDias: 180,
  periodicidadPago: 'al_vencimiento' as const,
  baseDias: 360 as const,
  fechaApertura: '2026-12-04',
}

const bancos = [
  makeBank({ id: 'a', nombre: 'A', tasaEA: 0.1, plazosDisponibles: [180] }),
  makeBank({ id: 'b', nombre: 'B', tasaEA: 0.12, montoMinimo: 5_000_000, plazosDisponibles: [] }),
  makeBank({ id: 'c', nombre: 'C', tasaEA: 0.11, plazosDisponibles: [90, 360] }),
]

describe('compararBancos', () => {
  const r = compararBancos(bancos, escenario)

  it('ordena por intereses netos y reproduce el caso de prueba', () => {
    expect(r.map((o) => o.bankId)).toEqual(['b', 'c', 'a'])
    expect(r.find((o) => o.bankId === 'a')).toMatchObject({
      rendimiento: { bruto: 48_809, retencion: 1_952, neto: 46_857 },
      total: 1_046_857,
      numeroPagos: 1,
    })
  })

  it('la mejor opción excluye bancos cuyo mínimo supera el monto', () => {
    expect(r.map((o) => [o.bankId, o.esMejor, o.bajoMinimo])).toEqual([
      ['b', false, true],
      ['c', true, false],
      ['a', false, false],
    ])
    const c = r.find((o) => o.bankId === 'c')
    const a = r.find((o) => o.bankId === 'a')
    expect(a?.diferenciaVsMejor).toBe((c?.rendimiento.neto ?? 0) - 46_857)
    // Un banco mejor que "la mejor" (pero no elegible) no muestra diferencia negativa.
    expect(r.find((o) => o.bankId === 'b')?.diferenciaVsMejor).toBe(0)
  })

  it('marca plazos no ofrecidos solo si el banco publica plazos', () => {
    expect(r.map((o) => [o.bankId, o.plazoNoOfrecido])).toEqual([
      ['b', false],
      ['c', true],
      ['a', false],
    ])
  })

  it('rentabilidad neta del periodo y NMV', () => {
    const a = r.find((o) => o.bankId === 'a')
    expect(a?.rentabilidadNeta).toBeCloseTo(0.046857, 6)
    expect(a?.nmv).toBeCloseTo(0.0956896851, 9)
  })

  it('sin bancos devuelve lista vacía', () => {
    expect(compararBancos([], escenario)).toEqual([])
  })
})

describe('mesParaMeta', () => {
  const { serie } = proyectarAhorro({
    capitalInicial: 0,
    aporteMensual: 1_000_000,
    tasaEA: 0,
    meses: 24,
  })

  it('primer mes en que el saldo alcanza la meta', () => {
    expect(mesParaMeta(serie, 12_000_000)).toBe(12)
    expect(mesParaMeta(serie, 12_000_001)).toBe(13)
    expect(mesParaMeta(serie, 0)).toBeNull()
  })

  it('null si no se alcanza en el horizonte', () => {
    expect(mesParaMeta(serie, 100_000_000)).toBeNull()
  })
})
