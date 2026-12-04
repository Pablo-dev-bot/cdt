import { describe, expect, it } from 'vitest'
import { buildSeed } from '@/infrastructure/storage'
import { pendingUpload } from './pendingUpload'

describe('pendingUpload', () => {
  const local = buildSeed('2026-12-04')

  it('todo pendiente si la cuenta está vacía', () => {
    const p = pendingUpload(local, { banks: [], cdts: [] })
    expect([p.banks.length, p.cdts.length]).toEqual([3, 4])
  })

  it('nada pendiente si ya se subió todo (aunque la cuenta tenga más)', () => {
    const p = pendingUpload(local, {
      banks: [...local.banks, { id: 'otro' }],
      cdts: [...local.cdts, { id: 'otro' }],
    })
    expect([p.banks.length, p.cdts.length]).toEqual([0, 0])
  })

  it('solo lo que falta', () => {
    const [primerCdt] = local.cdts
    const p = pendingUpload(local, { banks: local.banks, cdts: local.cdts.slice(1) })
    expect(p.banks).toEqual([])
    expect(p.cdts).toEqual([primerCdt])
  })
})
