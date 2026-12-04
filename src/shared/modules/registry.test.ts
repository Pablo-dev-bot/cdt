import { RiBankLine } from '@remixicon/react'
import { describe, expect, it } from 'vitest'
import { buildRegistry } from './registry'
import type { AppModule } from './types'

const Widget = () => null

function makeModule(id: string, overrides: Partial<AppModule> = {}): AppModule {
  return {
    id,
    enabled: true,
    routes: [{ path: id }],
    navItems: [{ id, to: `/${id}`, label: id, icon: RiBankLine, order: 10, mobile: true }],
    widgets: [{ id: `${id}-kpi`, order: 10, size: 'sm', Component: Widget }],
    ...overrides,
  }
}

describe('buildRegistry', () => {
  it('omite los módulos deshabilitados', () => {
    const registry = buildRegistry([makeModule('a'), makeModule('b', { enabled: false })])
    expect(registry.routes).toEqual([{ path: 'a' }])
    expect(registry.navItems.map((n) => n.id)).toEqual(['a'])
    expect(registry.widgets.map((w) => w.id)).toEqual(['a-kpi'])
  })

  it('ordena menú y widgets por "order"', () => {
    const registry = buildRegistry([
      makeModule('late', {
        navItems: [
          { id: 'late', to: '/late', label: 'late', icon: RiBankLine, order: 50, mobile: true },
        ],
        widgets: [{ id: 'late-kpi', order: 50, size: 'sm', Component: Widget }],
      }),
      makeModule('early', {
        navItems: [
          { id: 'early', to: '/early', label: 'early', icon: RiBankLine, order: 5, mobile: true },
        ],
        widgets: [{ id: 'early-kpi', order: 5, size: 'sm', Component: Widget }],
      }),
    ])
    expect(registry.navItems.map((n) => n.id)).toEqual(['early', 'late'])
    expect(registry.widgets.map((w) => w.id)).toEqual(['early-kpi', 'late-kpi'])
  })

  it('falla si dos módulos comparten id', () => {
    expect(() => buildRegistry([makeModule('a'), makeModule('a')])).toThrow(/duplicado/)
  })

  it('reúne las fuentes de portafolio y rechaza ids repetidos', () => {
    const source = {
      id: 'cdt',
      label: 'CDT',
      load: () => Promise.resolve(),
      reload: () => Promise.resolve(),
      subscribe: () => () => undefined,
      getState: () => ({ status: 'idle' as const, error: null }),
      getPosiciones: () => [],
      detailPath: (id: string) => `/${id}`,
    }
    expect(
      buildRegistry([makeModule('a', { portfolioSources: [source] })]).portfolioSources,
    ).toEqual([source])
    expect(() =>
      buildRegistry([
        makeModule('a', { portfolioSources: [source] }),
        makeModule('b', { portfolioSources: [source] }),
      ]),
    ).toThrow(/fuente de portafolio duplicado/)
  })
})
