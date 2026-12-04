import {
  calcularRendimientoCdt,
  calcularVencimiento,
  cronogramaPagos,
  eaANominalMensual,
  esIsoDateValida,
  PLAZO_MAXIMO_DIAS,
  type InterestBreakdown,
  type IsoDate,
  type Periodicidad,
  type Pesos,
  type Rate,
} from '@/domain/finance'
import { parseEntero, parsePesos, parsePorcentaje } from '@/shared/lib/parse'
import type { CdtFormValues } from '../schemas'

export interface CdtPreview {
  fechaVencimiento: IsoDate
  rendimiento: InterestBreakdown
  nmv: Rate
  /** Capital + intereses netos. */
  total: Pesos
  numeroPagos: number
  periodicidad: Periodicidad
}

type PreviewInput = Pick<
  CdtFormValues,
  'monto' | 'tasa' | 'plazoDias' | 'fechaApertura' | 'periodicidadPago' | 'baseDias'
>

/**
 * Vista previa en vivo del formulario. Devuelve null mientras los datos
 * mínimos no sean válidos. Todo el cálculo lo hace el dominio.
 */
export function calcularVistaPrevia(values: PreviewInput): CdtPreview | null {
  const monto = parsePesos(values.monto)
  const tasa = parsePorcentaje(values.tasa)
  const plazo = parseEntero(values.plazoDias)
  if (
    monto === null ||
    monto <= 0 ||
    tasa === null ||
    tasa <= 0 ||
    tasa > 1 ||
    plazo === null ||
    plazo < 1 ||
    plazo > PLAZO_MAXIMO_DIAS ||
    !esIsoDateValida(values.fechaApertura)
  ) {
    return null
  }

  const terms = {
    montoInvertido: monto,
    tasaEA: tasa,
    plazoDias: plazo,
    fechaApertura: values.fechaApertura,
    periodicidadPago: values.periodicidadPago,
    baseDias: values.baseDias === '365' ? (365 as const) : (360 as const),
  }
  const rendimiento = calcularRendimientoCdt(terms)
  return {
    fechaVencimiento: calcularVencimiento(terms.fechaApertura, plazo),
    rendimiento,
    nmv: eaANominalMensual(tasa),
    total: monto + rendimiento.neto,
    numeroPagos: cronogramaPagos(terms).length,
    periodicidad: values.periodicidadPago,
  }
}

export function useCdtPreview(values: PreviewInput): CdtPreview | null {
  return calcularVistaPrevia(values)
}
