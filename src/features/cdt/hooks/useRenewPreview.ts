import {
  calcularRendimientoCdt,
  calcularVencimiento,
  type Cdt,
  type InterestBreakdown,
  type IsoDate,
  type Pesos,
} from '@/domain/finance'
import { parseEntero, parsePesos, parsePorcentaje } from '@/shared/lib/parse'
import type { RenewFormValues } from '../schemas'

export interface RenewPreview {
  capitalAnterior: Pesos
  interesesNetos: Pesos
  aporte: Pesos
  nuevoCapital: Pesos
  fechaVencimiento: IsoDate | null
  rendimientoNuevo: InterestBreakdown | null
}

/**
 * Vista previa de la renovación: capital nuevo = capital + intereses netos + aporte,
 * y el rendimiento del CDT resultante si tasa y plazo son válidos.
 */
export function calcularRenovacion(cdt: Cdt, values: RenewFormValues): RenewPreview {
  const interesesNetos = values.reinvertir ? calcularRendimientoCdt(cdt).neto : 0
  const aporte = values.aporte === '' ? 0 : (parsePesos(values.aporte) ?? 0)
  const nuevoCapital = cdt.montoInvertido + interesesNetos + aporte
  const tasa = parsePorcentaje(values.tasa)
  const plazo = parseEntero(values.plazoDias)
  const valido = tasa !== null && tasa > 0 && tasa <= 1 && plazo !== null && plazo >= 1

  return {
    capitalAnterior: cdt.montoInvertido,
    interesesNetos,
    aporte,
    nuevoCapital,
    fechaVencimiento: valido ? calcularVencimiento(values.fechaApertura, plazo) : null,
    rendimientoNuevo: valido
      ? calcularRendimientoCdt({
          montoInvertido: nuevoCapital,
          tasaEA: tasa,
          plazoDias: plazo,
          fechaApertura: values.fechaApertura,
          periodicidadPago: cdt.periodicidadPago,
          baseDias: cdt.baseDias,
        })
      : null,
  }
}
