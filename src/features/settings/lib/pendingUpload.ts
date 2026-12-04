import type { Bank, Cdt } from '@/domain/finance'

export interface PendingUpload {
  banks: Bank[]
  cdts: Cdt[]
}

/**
 * Datos de este navegador que aún no están en la cuenta (comparando por id).
 * Así la tarjeta de subida no vuelve a ofrecer lo que ya se subió.
 * @example pendingUpload(local, cuenta) // { banks: [], cdts: [cdtNuevo] }
 */
export function pendingUpload(
  local: PendingUpload,
  account: { banks: readonly Pick<Bank, 'id'>[]; cdts: readonly Pick<Cdt, 'id'>[] },
): PendingUpload {
  const bankIds = new Set(account.banks.map((b) => b.id))
  const cdtIds = new Set(account.cdts.map((c) => c.id))
  return {
    banks: local.banks.filter((b) => !bankIds.has(b.id)),
    cdts: local.cdts.filter((c) => !cdtIds.has(c.id)),
  }
}
