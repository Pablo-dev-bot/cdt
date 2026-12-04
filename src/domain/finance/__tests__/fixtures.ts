import type { Bank, Cdt } from '../types'
import type { Posicion } from '../portfolio'

/** Caso de prueba oficial: $1.000.000 al 10 % E.A., 180 días, base 360, al vencimiento. */
export const casoOficial: Cdt = {
  id: 'cdt-1',
  bankId: 'bank-a',
  montoInvertido: 1_000_000,
  tasaEA: 0.1,
  plazoDias: 180,
  fechaApertura: '2026-01-01',
  fechaVencimiento: '2026-06-30',
  periodicidadPago: 'al_vencimiento',
  baseDias: 360,
  estado: 'activo',
  renovacionAutomatica: false,
}

export function makeCdt(overrides: Partial<Cdt> = {}): Cdt {
  return { ...casoOficial, ...overrides }
}

export function makeBank(overrides: Partial<Bank> = {}): Bank {
  return {
    id: 'bank-a',
    nombre: 'Banco A',
    color: '#047857',
    tasaEA: 0.1,
    fechaActualizacionTasa: '2026-12-01',
    montoMinimo: 500_000,
    plazosDisponibles: [90, 180, 360],
    ...overrides,
  }
}

const cero = { bruto: 0, retencion: 0, neto: 0 }

export function makePosicion(overrides: Partial<Posicion> = {}): Posicion {
  return {
    id: 'p-1',
    tipo: 'cdt',
    institucionId: 'bank-a',
    capital: 1_000_000,
    tasaEA: 0.1,
    fechaInicio: '2026-01-01',
    fechaVencimiento: '2026-06-30',
    activo: true,
    rendimiento: cero,
    devengado: cero,
    ...overrides,
  }
}
