import { contarCdtsPorBanco, estadoTasaBanco, hoyIso, type Bank } from '@/domain/finance'
import { useCdts } from '@/features/cdt'
import { useBanks } from './useBanks'

export interface BankListItem {
  bank: Bank
  cantidadCdts: number
  diasDesdeActualizacion: number
  tasaDesactualizada: boolean
}

/** Catálogo de bancos con CDT asociados y frescura de la tasa. */
export function useBankList() {
  const banks = useBanks()
  const cdts = useCdts()
  const hoy = hoyIso()
  const conteo = contarCdtsPorBanco(cdts.cdts)

  return {
    status: banks.status === 'ready' && cdts.status === 'ready' ? 'ready' : banks.status,
    error: banks.error ?? cdts.error,
    reload: () => Promise.all([banks.reload(), cdts.reload()]),
    items: banks.banks.map((bank): BankListItem => {
      const tasa = estadoTasaBanco(bank, hoy)
      return {
        bank,
        cantidadCdts: conteo.get(bank.id) ?? 0,
        diasDesdeActualizacion: tasa.dias,
        tasaDesactualizada: tasa.desactualizada,
      }
    }),
  }
}
