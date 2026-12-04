import { describe, expect, it } from 'vitest'
import {
  calcularDevengadoCdt,
  calcularRendimientoCdt,
  calcularVencimiento,
  crearCdt,
  cronogramaPagos,
  diasParaVencimiento,
  estadoEfectivo,
  historialRenovaciones,
  renovarCdt,
  rentabilidadNetaPeriodo,
} from '../cdt'
import { DomainError } from '../errors'
import { casoOficial, makeCdt } from './fixtures'

describe('calcularVencimiento', () => {
  it('suma el plazo en días calendario', () => {
    expect(calcularVencimiento('2026-01-01', 180)).toBe('2026-06-30')
    expect(calcularVencimiento('2026-12-04', 90)).toBe('2027-03-04')
    expect(calcularVencimiento('2028-02-01', 29)).toBe('2028-03-01') // año bisiesto
  })
})

describe('calcularRendimientoCdt', () => {
  it('caso de prueba: $1.000.000, 10 % E.A., 180 días, base 360', () => {
    expect(calcularRendimientoCdt(casoOficial)).toEqual({
      bruto: 48_809,
      retencion: 1_952,
      neto: 46_857,
    })
  })

  it('base 365 rinde menos para el mismo plazo', () => {
    expect(calcularRendimientoCdt(makeCdt({ baseDias: 365 }))).toEqual({
      bruto: 48_124,
      retencion: 1_925,
      neto: 46_199,
    })
  })

  it('pago mensual: 6 pagos sobre capital constante, retención en cada pago', () => {
    const terms = makeCdt({ periodicidadPago: 'mensual' })
    const pagos = cronogramaPagos(terms)
    expect(pagos).toHaveLength(6)
    for (const pago of pagos) {
      expect(pago).toMatchObject({ dias: 30, bruto: 7_974, retencion: 319, neto: 7_655 })
    }
    expect(pagos[0]).toMatchObject({ fechaInicio: '2026-01-01', fechaPago: '2026-01-31' })
    expect(pagos[5]?.fechaPago).toBe('2026-06-30')
    expect(calcularRendimientoCdt(terms)).toEqual({ bruto: 47_844, retencion: 1_914, neto: 45_930 })
  })

  it('pago trimestral a 360 días: 4 pagos', () => {
    const terms = makeCdt({ periodicidadPago: 'trimestral', plazoDias: 360 })
    expect(cronogramaPagos(terms)).toHaveLength(4)
    expect(calcularRendimientoCdt(terms)).toEqual({ bruto: 96_456, retencion: 3_860, neto: 92_596 })
  })

  it('si el plazo no es múltiplo del periodo, el último pago cubre los días restantes', () => {
    const pagos = cronogramaPagos(makeCdt({ periodicidadPago: 'mensual', plazoDias: 100 }))
    expect(pagos.map((p) => p.dias)).toEqual([30, 30, 30, 10])
    expect(pagos[3]).toMatchObject({ bruto: 2_651, retencion: 106, neto: 2_545 })
  })

  it('un periodo mayor que el plazo se trata como pago al vencimiento', () => {
    const pagos = cronogramaPagos(makeCdt({ periodicidadPago: 'semestral', plazoDias: 90 }))
    expect(pagos).toHaveLength(1)
    expect(pagos[0]?.dias).toBe(90)
  })

  it('rechaza plazos inválidos', () => {
    expect(() => cronogramaPagos(makeCdt({ plazoDias: 0 }))).toThrow(RangeError)
    expect(() => cronogramaPagos(makeCdt({ plazoDias: 10.5 }))).toThrow(RangeError)
  })

  it('rentabilidad neta del periodo', () => {
    expect(rentabilidadNetaPeriodo(casoOficial)).toBeCloseTo(0.046857, 6)
  })
})

describe('calcularDevengadoCdt', () => {
  it('es 0 antes de la apertura y el día de apertura', () => {
    expect(calcularDevengadoCdt(casoOficial, '2025-12-01')).toMatchObject({
      bruto: 0,
      diasTranscurridos: 0,
      progreso: 0,
    })
    expect(calcularDevengadoCdt(casoOficial, '2026-01-01').bruto).toBe(0)
  })

  it('al vencimiento: misma fórmula con días transcurridos', () => {
    const d = calcularDevengadoCdt(casoOficial, '2026-03-02') // día 60
    expect(d).toMatchObject({ bruto: 16_012, retencion: 640, neto: 15_372, diasTranscurridos: 60 })
    expect(d.progreso).toBeCloseTo(60 / 180, 10)
    expect(d.pagado).toEqual({ bruto: 0, retencion: 0, neto: 0 })
  })

  it('después del vencimiento es igual al rendimiento total', () => {
    const d = calcularDevengadoCdt(casoOficial, '2027-01-01')
    expect(d).toMatchObject({ bruto: 48_809, retencion: 1_952, neto: 46_857, progreso: 1 })
  })

  it('pago mensual: pagos causados + parte del periodo en curso', () => {
    const terms = makeCdt({ periodicidadPago: 'mensual' })
    const d = calcularDevengadoCdt(terms, '2026-02-15') // 1 pago (31 ene) + 15 días
    expect(d.pagado).toEqual({ bruto: 7_974, retencion: 319, neto: 7_655 })
    expect(d).toMatchObject({ bruto: 7_974 + 3_979, retencion: 319 + 159, neto: 7_655 + 3_820 })
    expect(d.diasTranscurridos).toBe(45)
  })

  it('el día exacto de un pago lo cuenta como pagado', () => {
    const d = calcularDevengadoCdt(makeCdt({ periodicidadPago: 'mensual' }), '2026-01-31')
    expect(d.pagado.bruto).toBe(7_974)
    expect(d.bruto).toBe(7_974)
  })
})

describe('vencimiento y estado', () => {
  it('días para el vencimiento', () => {
    expect(diasParaVencimiento(casoOficial, '2026-06-23')).toBe(7)
    expect(diasParaVencimiento(casoOficial, '2026-07-01')).toBe(-1)
  })

  it('un CDT activo cuya fecha llegó se muestra vencido', () => {
    expect(estadoEfectivo(casoOficial, '2026-06-29')).toBe('activo')
    expect(estadoEfectivo(casoOficial, '2026-06-30')).toBe('vencido')
    expect(estadoEfectivo(makeCdt({ estado: 'cancelado' }), '2026-07-30')).toBe('cancelado')
  })

  it('crearCdt deriva vencimiento y estado', () => {
    const { id, fechaVencimiento, estado, ...draft } = casoOficial
    expect([id, fechaVencimiento, estado]).toEqual(['cdt-1', '2026-06-30', 'activo'])
    const cdt = crearCdt({ ...draft, plazoDias: 90 }, 'nuevo')
    expect(cdt).toMatchObject({ id: 'nuevo', estado: 'activo', fechaVencimiento: '2026-04-01' })
  })
})

describe('renovarCdt', () => {
  it('capital nuevo = capital + intereses netos + aporte; el anterior queda renovado', () => {
    const { anterior, nuevo } = renovarCdt(casoOficial, {
      nuevoId: 'cdt-2',
      aporteAdicional: 500_000,
      tasaEA: 0.11,
    })
    expect(anterior.estado).toBe('renovado')
    expect(nuevo).toMatchObject({
      id: 'cdt-2',
      montoInvertido: 1_000_000 + 46_857 + 500_000,
      tasaEA: 0.11,
      plazoDias: 180,
      fechaApertura: '2026-06-30',
      fechaVencimiento: '2026-12-27',
      estado: 'activo',
      renovadoDesde: 'cdt-1',
    })
  })

  it('sin reinvertir intereses conserva el capital', () => {
    const { nuevo } = renovarCdt(casoOficial, { nuevoId: 'x', reinvertirIntereses: false })
    expect(nuevo.montoInvertido).toBe(1_000_000)
  })

  it('no modifica el CDT original (función pura)', () => {
    const original = { ...casoOficial }
    renovarCdt(casoOficial, { nuevoId: 'x' })
    expect(casoOficial).toEqual(original)
  })

  it('solo renueva CDT activos o vencidos', () => {
    expect(() => renovarCdt(makeCdt({ estado: 'cancelado' }), { nuevoId: 'x' })).toThrow(
      DomainError,
    )
    expect(() => renovarCdt(makeCdt({ estado: 'renovado' }), { nuevoId: 'x' })).toThrow(DomainError)
    expect(() => renovarCdt(makeCdt({ estado: 'vencido' }), { nuevoId: 'x' })).not.toThrow()
  })

  it('rechaza aportes negativos o con decimales', () => {
    expect(() => renovarCdt(casoOficial, { nuevoId: 'x', aporteAdicional: -1 })).toThrow(
      DomainError,
    )
    expect(() => renovarCdt(casoOficial, { nuevoId: 'x', aporteAdicional: 10.5 })).toThrow(
      DomainError,
    )
  })

  it('historial de renovaciones del más antiguo al más reciente', () => {
    const a = makeCdt({ id: 'a', estado: 'renovado' })
    const b = makeCdt({ id: 'b', estado: 'renovado', renovadoDesde: 'a' })
    const c = makeCdt({ id: 'c', renovadoDesde: 'b' })
    expect(historialRenovaciones([c, a, b], 'c').map((x) => x.id)).toEqual(['a', 'b', 'c'])
    expect(historialRenovaciones([a], 'zzz')).toEqual([])
  })
})
