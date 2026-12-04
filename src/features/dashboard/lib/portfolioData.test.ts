import { describe, expect, it, vi } from 'vitest'
import type { PortfolioSource, PortfolioSourceState } from '@/shared/investments'
import { alertText } from './alertText'
import { combinedStatus, combineSources } from './combineSources'
import { makePortfolioData } from './testData'

describe('buildPortfolioData', () => {
  const data = makePortfolioData()

  it('resume solo posiciones activas', () => {
    expect(data.resumen.capitalInvertido).toBe(4_000_000)
    expect(data.resumen.cantidadActivas).toBe(2)
    expect(data.resumen.tasaPromedioPonderada).toBeCloseTo(0.115, 12)
  })

  it('distribución con nombre y color del banco', () => {
    expect(data.distribucion).toEqual([
      expect.objectContaining({ institucionId: 'b2', nombre: 'Banco Dos', participacion: 0.75 }),
      expect.objectContaining({ institucionId: 'b1', nombre: 'Banco Uno', color: '#257de0' }),
    ])
  })

  it('tasas del catálogo ordenadas de mayor a menor, con frescura', () => {
    expect(data.tasasBancos.map((b) => [b.nombre, b.desactualizada])).toEqual([
      ['Banco Dos', true],
      ['Banco Uno', false],
    ])
  })

  it('próximo vencimiento con días restantes y ruta', () => {
    expect(data.proximo).toMatchObject({
      diasRestantes: 3,
      path: '/cdts/c1',
      institucion: { nombre: 'Banco Uno' },
    })
  })

  it('proyección desde el valor actual con el aporte mensual', () => {
    expect(data.proyeccion.serie[0]?.saldo).toBe(data.resumen.valorActual)
    expect(data.proyeccion.serie[1]?.aportado).toBe(data.resumen.valorActual + 1_000_000)
    expect(data.proyeccion.hitos.map((h) => h.anios)).toEqual([1, 3, 5])
  })

  it('alertas con nombre del banco, ruta y texto', () => {
    expect(data.alertas.map((a) => [a.alerta.tipo, a.path])).toEqual([
      ['vencimiento_proximo', '/cdts/c1'],
      ['tasa_desactualizada', '/bancos/b2/editar'],
    ])
    expect(data.alertas.map(alertText)).toEqual([
      'Tu CDT en Banco Uno vence en 3 días.',
      'La tasa de Banco Dos no se actualiza hace 94 días.',
    ])
  })

  it('alerta de Fogafín y de tasa real negativa', () => {
    const d = makePortfolioData({
      cdts: [
        {
          ...makePortfolioDataCdt(),
          montoInvertido: 60_000_000,
          tasaEA: 0.04,
          fechaVencimiento: '2027-06-01',
        },
      ],
      settings: { inflacionAnual: 0.06 },
    })
    const textos = d.alertas.map(alertText)
    expect(textos[0]).toBe(
      'Tienes $60.000.000 en Banco Uno: superas en $10.000.000 la cobertura de Fogafín ($50.000.000 por entidad).',
    )
    expect(textos[1]).toMatch(/^Tu tasa real es -1,89%/)
    expect(d.alertas.slice(0, 2).every((a) => a.alerta.severidad === 'risk')).toBe(true)
  })
})

function makePortfolioDataCdt() {
  return {
    id: 'x',
    bankId: 'b1',
    montoInvertido: 1_000_000,
    tasaEA: 0.1,
    plazoDias: 180,
    fechaApertura: '2026-12-01',
    fechaVencimiento: '2027-05-30',
    periodicidadPago: 'al_vencimiento' as const,
    baseDias: 360 as const,
    estado: 'activo' as const,
    renovacionAutomatica: false,
  }
}

function fakeSource(id: string, initial: PortfolioSourceState) {
  let state = initial
  const listeners = new Set<() => void>()
  const source: PortfolioSource = {
    id,
    label: id,
    load: vi.fn(() => Promise.resolve()),
    reload: vi.fn(() => Promise.resolve()),
    subscribe: (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    getState: () => state,
    getPosiciones: () => [],
    detailPath: (x) => `/${x}`,
  }
  const set = (next: PortfolioSourceState) => {
    state = next
    listeners.forEach((l) => {
      l()
    })
  }
  return { source, set, listeners }
}

describe('combineSources', () => {
  it('el snapshot es estable hasta que una fuente cambia', () => {
    const a = fakeSource('a', { status: 'loading', error: null })
    const b = fakeSource('b', { status: 'ready', error: null })
    const combined = combineSources([a.source, b.source])
    const first = combined.getSnapshot()
    expect(combined.getSnapshot()).toBe(first)

    a.set({ status: 'ready', error: null })
    const second = combined.getSnapshot()
    expect(second).not.toBe(first)
    expect(second.map((s) => s.status)).toEqual(['ready', 'ready'])
  })

  it('se suscribe y desuscribe de todas las fuentes', () => {
    const a = fakeSource('a', { status: 'idle', error: null })
    const b = fakeSource('b', { status: 'idle', error: null })
    const listener = vi.fn()
    const unsubscribe = combineSources([a.source, b.source]).subscribe(listener)
    b.set({ status: 'loading', error: null })
    expect(listener).toHaveBeenCalledOnce()
    unsubscribe()
    expect(a.listeners.size + b.listeners.size).toBe(0)
  })

  it('combina estados: error > cargando > listo', () => {
    expect(combinedStatus([{ status: 'ready' }, { status: 'ready' }])).toBe('ready')
    expect(combinedStatus([{ status: 'ready' }, { status: 'idle' }])).toBe('loading')
    expect(combinedStatus([{ status: 'loading' }, { status: 'error' }])).toBe('error')
  })
})
