import {
  addDaysIso,
  crearCdt,
  renovarCdt,
  type Bank,
  type Cdt,
  type IsoDate,
} from '@/domain/finance'

/** Prefijo de ids de los datos de ejemplo: permite reconocerlos y borrarlos. */
export const SEED_ID_PREFIX = 'ejemplo-'

export function esDatoDeEjemplo(id: string): boolean {
  return id.startsWith(SEED_ID_PREFIX)
}

/**
 * Colores: los 3 primeros de BANK_SWATCHES (validados para daltonismo).
 * Datos de ejemplo: 3 bancos FICTICIOS con tasas de demostración (no son
 * tasas reales de ningún banco) y 4 CDT. Las fechas se calculan respecto a
 * `hoy` para que el dashboard muestre casos útiles:
 * - un CDT renovado (historial) cuyo sucesor vence en 5 días (alerta),
 * - un CDT con pago mensual a mitad de plazo,
 * - un CDT reciente con renovación automática,
 * - un banco con la tasa sin actualizar hace 45 días (alerta).
 */
export function buildSeed(hoy: IsoDate): { banks: Bank[]; cdts: Cdt[] } {
  const id = (sufijo: string) => `${SEED_ID_PREFIX}${sufijo}`
  const hace = (dias: number) => addDaysIso(hoy, -dias)

  const banks: Bank[] = [
    {
      id: id('banco-a'),
      nombre: 'Banco Ejemplo A',
      color: '#257de0',
      tasaEA: 0.095,
      fechaActualizacionTasa: hace(2),
      montoMinimo: 500_000,
      plazosDisponibles: [90, 180, 360],
    },
    {
      id: id('banco-b'),
      nombre: 'Banco Ejemplo B',
      color: '#f47230',
      tasaEA: 0.1025,
      fechaActualizacionTasa: hace(10),
      montoMinimo: 1_000_000,
      plazosDisponibles: [180, 360, 540],
    },
    {
      id: id('banco-c'),
      nombre: 'Banco Ejemplo C',
      color: '#00b894',
      tasaEA: 0.11,
      fechaActualizacionTasa: hace(45),
      montoMinimo: 200_000,
      plazosDisponibles: [60, 90, 180],
    },
  ]

  // CDT original a 90 días que ya venció y se renovó a 180 días.
  const original = crearCdt(
    {
      bankId: id('banco-a'),
      montoInvertido: 4_900_000,
      tasaEA: 0.092,
      plazoDias: 90,
      fechaApertura: hace(265),
      periodicidadPago: 'al_vencimiento',
      baseDias: 360,
      renovacionAutomatica: false,
      notas: 'Primer CDT del plan de ahorro.',
    },
    id('cdt-1'),
  )
  const { anterior, nuevo } = renovarCdt(original, {
    nuevoId: id('cdt-2'),
    tasaEA: 0.095,
    plazoDias: 180,
    aporteAdicional: 100_000,
  })

  const mensual = crearCdt(
    {
      bankId: id('banco-b'),
      montoInvertido: 10_000_000,
      tasaEA: 0.1025,
      plazoDias: 360,
      fechaApertura: hace(100),
      periodicidadPago: 'mensual',
      baseDias: 360,
      renovacionAutomatica: false,
    },
    id('cdt-3'),
  )

  const reciente = crearCdt(
    {
      bankId: id('banco-c'),
      montoInvertido: 3_000_000,
      tasaEA: 0.11,
      plazoDias: 90,
      fechaApertura: hace(30),
      periodicidadPago: 'al_vencimiento',
      baseDias: 365,
      renovacionAutomatica: true,
    },
    id('cdt-4'),
  )

  return { banks, cdts: [anterior, nuevo, mensual, reciente] }
}
