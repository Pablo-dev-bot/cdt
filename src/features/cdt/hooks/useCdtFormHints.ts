import type { Bank } from '@/domain/finance'
import { parsePesos } from '@/shared/lib/parse'
import type { CdtFormValues } from '../schemas'

export interface CdtFormHints {
  bank: Bank | undefined
  /** Monto mínimo del banco si el monto escrito es menor; si no, null. */
  bajoMinimo: number | null
  plazosSugeridos: number[]
}

/** Ayudas contextuales del formulario según el banco elegido. */
export function calcularAyudasFormulario(
  values: Pick<CdtFormValues, 'bankId' | 'monto'>,
  banks: readonly Bank[],
): CdtFormHints {
  const bank = banks.find((b) => b.id === values.bankId)
  const monto = parsePesos(values.monto)
  return {
    bank,
    bajoMinimo:
      bank && monto !== null && monto > 0 && monto < bank.montoMinimo ? bank.montoMinimo : null,
    plazosSugeridos: bank?.plazosDisponibles ?? [],
  }
}
