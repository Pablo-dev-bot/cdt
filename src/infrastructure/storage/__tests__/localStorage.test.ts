import { describe, expect, it } from 'vitest'
import { StorageError } from '../errors'
import { createMemoryKeyValueStore, type KeyValueStore } from '../local/keyValueStore'
import { createLocalStorage, LOCAL_DATA_KEY } from '../local/localStorageProvider'
import { bankDraft, describeStorageContract } from './storageContract'

function makeLocal(store: KeyValueStore = createMemoryKeyValueStore()) {
  let n = 0
  return createLocalStorage({
    store,
    generateId: () => `id-${++n}`,
    now: () => new Date('2026-12-04T15:00:00.000Z'),
  })
}

describeStorageContract('localStorage', () => makeLocal())

describe('proveedor local: casos propios', () => {
  it('persiste en un documento versionado bajo una sola clave', async () => {
    const store = createMemoryKeyValueStore()
    await makeLocal(store).banks.create(bankDraft)
    const raw = store.getItem(LOCAL_DATA_KEY)
    expect(raw).not.toBeNull()
    expect(JSON.parse(raw ?? '{}')).toMatchObject({ version: 1, banks: [{ id: 'id-1' }] })
  })

  it('reporta datos corruptos en vez de perderlos', async () => {
    for (const raw of ['{no es json', JSON.stringify({ version: 1, banks: 'x' })]) {
      const storage = makeLocal(createMemoryKeyValueStore({ [LOCAL_DATA_KEY]: raw }))
      await expect(storage.banks.list()).rejects.toMatchObject({ code: 'corrupt' })
    }
  })

  it('traduce el error de cuota a StorageError "quota"', async () => {
    const lleno: KeyValueStore = {
      ...createMemoryKeyValueStore(),
      setItem: () => {
        throw new DOMException('lleno', 'QuotaExceededError')
      },
    }
    const error: unknown = await makeLocal(lleno)
      .banks.create(bankDraft)
      .catch((e: unknown) => e)
    expect(error).toBeInstanceOf(StorageError)
    expect(error).toMatchObject({ code: 'quota', retryable: false })
  })

  it('localStorage bloqueado se reporta como "unavailable" (reintentable)', async () => {
    const bloqueado: KeyValueStore = {
      getItem: () => {
        throw new Error('SecurityError')
      },
      setItem: () => undefined,
      removeItem: () => undefined,
    }
    await expect(makeLocal(bloqueado).cdts.list()).rejects.toMatchObject({
      code: 'unavailable',
      retryable: true,
    })
  })

  it('la fecha de exportación usa el reloj inyectado', async () => {
    expect((await makeLocal().data.exportAll()).exportadoEn).toBe('2026-12-04T15:00:00.000Z')
  })
})
