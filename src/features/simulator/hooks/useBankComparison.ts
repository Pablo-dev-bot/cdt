import {
  compararBancos,
  estadoTasaBanco,
  hoyIso,
  PLAZO_MAXIMO_DIAS,
  type BaseDias,
  type OpcionComparada,
  type Periodicidad,
} from '@/domain/finance'
import { useBanks } from '@/features/banks'
import { parseEntero, parsePesos } from '@/shared/lib/parse'

export interface CompareInput {
  monto: string
  plazoDias: string
  periodicidadPago: Periodicidad
  baseDias: '360' | '365'
}

export interface CompareResult {
  status: 'loading' | 'ready' | 'error'
  error: unknown
  reload: () => void
  hasBanks: boolean
  /** null si los datos de entrada no son válidos. */
  opciones: OpcionComparada[] | null
  /** Valores válidos del escenario (para crear el CDT). */
  escenario: { monto: number; plazoDias: number } | null
  algunaTasaDesactualizada: boolean
}

/** Compara el mismo CDT en todos los bancos del catálogo (cálculo en el dominio). */
export function useBankComparison(input: CompareInput): CompareResult {
  const { banks, status, error, reload } = useBanks()
  const hoy = hoyIso()
  const monto = parsePesos(input.monto)
  const plazo = parseEntero(input.plazoDias)
  const valido =
    monto !== null && monto > 0 && plazo !== null && plazo >= 1 && plazo <= PLAZO_MAXIMO_DIAS
  const baseDias: BaseDias = input.baseDias === '365' ? 365 : 360

  return {
    status: status === 'ready' ? 'ready' : status === 'error' ? 'error' : 'loading',
    error,
    reload: () => void reload(),
    hasBanks: banks.length > 0,
    opciones: valido
      ? compararBancos(banks, {
          monto,
          plazoDias: plazo,
          periodicidadPago: input.periodicidadPago,
          baseDias,
          fechaApertura: hoy,
        })
      : null,
    escenario: valido ? { monto, plazoDias: plazo } : null,
    algunaTasaDesactualizada: banks.some((b) => estadoTasaBanco(b, hoy).desactualizada),
  }
}
