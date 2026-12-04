import { calcularRendimientoCdt, cronogramaPagos } from './cdt'
import { eaANominalMensual } from './rates'
import type { PuntoProyeccion } from './projections'
import type { Bank, BaseDias, InterestBreakdown, IsoDate, Periodicidad, Pesos, Rate } from './types'

export interface EscenarioComparacion {
  monto: Pesos
  plazoDias: number
  periodicidadPago: Periodicidad
  baseDias: BaseDias
  /** Fecha de apertura supuesta (solo afecta fechas, no montos). */
  fechaApertura: IsoDate
}

export interface OpcionComparada {
  bankId: string
  nombre: string
  color: string
  tasaEA: Rate
  nmv: Rate
  rendimiento: InterestBreakdown
  /** Capital + intereses netos. */
  total: Pesos
  /** Intereses netos / capital, para todo el plazo. */
  rentabilidadNeta: Rate
  /** Pesos netos menos que la mejor opción (0 para la mejor). */
  diferenciaVsMejor: Pesos
  numeroPagos: number
  /** Monto mínimo que exige el banco. */
  montoMinimo: Pesos
  /** El monto es menor al mínimo del banco. */
  bajoMinimo: boolean
  /** El banco publica plazos y este no está entre ellos. */
  plazoNoOfrecido: boolean
  esMejor: boolean
}

/**
 * Compara el mismo CDT (monto, plazo, periodicidad, base) en cada banco con su
 * tasa E.A. actual. Ordena por intereses netos (mayor primero). La "mejor"
 * opción es la de más intereses netos entre los bancos que admiten el monto.
 *
 * Fórmula por banco: neto = Σ pagos (capital × ((1+EA)^(días/base) − 1)) − 4 %
 * @example compararBancos(bancos, { monto: 1_000_000, plazoDias: 180, ... })[0].nombre // el de mayor neto
 */
export function compararBancos(
  banks: readonly Bank[],
  escenario: EscenarioComparacion,
): OpcionComparada[] {
  const opciones = banks.map((bank) => {
    const terms = {
      montoInvertido: escenario.monto,
      tasaEA: bank.tasaEA,
      plazoDias: escenario.plazoDias,
      fechaApertura: escenario.fechaApertura,
      periodicidadPago: escenario.periodicidadPago,
      baseDias: escenario.baseDias,
    }
    const rendimiento = calcularRendimientoCdt(terms)
    return {
      bankId: bank.id,
      nombre: bank.nombre,
      color: bank.color,
      tasaEA: bank.tasaEA,
      nmv: eaANominalMensual(bank.tasaEA),
      rendimiento,
      total: escenario.monto + rendimiento.neto,
      rentabilidadNeta: escenario.monto > 0 ? rendimiento.neto / escenario.monto : 0,
      diferenciaVsMejor: 0,
      numeroPagos: cronogramaPagos(terms).length,
      montoMinimo: bank.montoMinimo,
      bajoMinimo: escenario.monto < bank.montoMinimo,
      plazoNoOfrecido:
        bank.plazosDisponibles.length > 0 && !bank.plazosDisponibles.includes(escenario.plazoDias),
      esMejor: false,
    }
  })

  opciones.sort(
    (a, b) => b.rendimiento.neto - a.rendimiento.neto || a.nombre.localeCompare(b.nombre, 'es'),
  )
  const mejor = opciones.find((o) => !o.bajoMinimo)
  return opciones.map((o) => ({
    ...o,
    esMejor: o === mejor,
    diferenciaVsMejor: mejor ? Math.max(mejor.rendimiento.neto - o.rendimiento.neto, 0) : 0,
  }))
}

/**
 * Primer mes en que el saldo proyectado alcanza la meta; null si no la alcanza
 * dentro de la proyección (o si no hay meta).
 * @example mesParaMeta(proyeccion.serie, 50_000_000) // 41
 */
export function mesParaMeta(serie: readonly PuntoProyeccion[], meta: Pesos): number | null {
  if (meta <= 0) return null
  return serie.find((p) => p.saldo >= meta)?.mes ?? null
}
