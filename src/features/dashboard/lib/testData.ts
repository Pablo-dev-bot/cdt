import type { Bank, Cdt, Settings } from '@/domain/finance'
import { cdtInvestmentType } from '@/domain/investments'
import { buildPortfolioData, type PortfolioData } from './portfolioData'

/** Datos fijos para pruebas del dashboard (no forman parte de la app). */
export const HOY = '2026-12-04'

export const testBanks: Bank[] = [
  {
    id: 'b1',
    nombre: 'Banco Uno',
    color: '#257de0',
    tasaEA: 0.1,
    fechaActualizacionTasa: '2026-12-01',
    montoMinimo: 0,
    plazosDisponibles: [180],
  },
  {
    id: 'b2',
    nombre: 'Banco Dos',
    color: '#f47230',
    tasaEA: 0.12,
    fechaActualizacionTasa: '2026-09-01',
    montoMinimo: 0,
    plazosDisponibles: [360],
  },
]

function cdt(overrides: Partial<Cdt>): Cdt {
  return {
    id: 'c1',
    bankId: 'b1',
    montoInvertido: 1_000_000,
    tasaEA: 0.1,
    plazoDias: 180,
    fechaApertura: '2026-06-10',
    fechaVencimiento: '2026-12-07',
    periodicidadPago: 'al_vencimiento',
    baseDias: 360,
    estado: 'activo',
    renovacionAutomatica: false,
    ...overrides,
  }
}

export const testCdts: Cdt[] = [
  // Caso oficial: vence en 3 días.
  cdt({ id: 'c1' }),
  cdt({
    id: 'c2',
    bankId: 'b2',
    montoInvertido: 3_000_000,
    tasaEA: 0.12,
    plazoDias: 360,
    fechaApertura: '2026-10-01',
    fechaVencimiento: '2027-09-26',
  }),
  cdt({ id: 'c3', estado: 'cancelado', montoInvertido: 9_000_000 }),
]

export const testSettings: Settings = {
  inflacionAnual: 0.05,
  aporteMensual: 1_000_000,
  metaAhorro: 8_000_000,
}

export function makePortfolioData(
  overrides: { cdts?: Cdt[]; banks?: Bank[]; settings?: Partial<Settings> } = {},
): PortfolioData {
  return buildPortfolioData({
    posiciones: (overrides.cdts ?? testCdts).map((c) => cdtInvestmentType.resumir(c, HOY)),
    banks: overrides.banks ?? testBanks,
    settings: { ...testSettings, ...overrides.settings },
    hoy: HOY,
    detailPath: (id) => `/cdts/${id}`,
  })
}
