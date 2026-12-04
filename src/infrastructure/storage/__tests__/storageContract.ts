import { beforeEach, describe, expect, it } from 'vitest'
import { SETTINGS_POR_DEFECTO, type CdtDraft } from '@/domain/finance'
import { StorageError } from '../errors'
import type { AppStorage, BankDraft } from '../repositories'

export const bankDraft: BankDraft = {
  nombre: 'Banco Prueba',
  color: '#047857',
  tasaEA: 0.1,
  fechaActualizacionTasa: '2026-12-01',
  montoMinimo: 500_000,
  plazosDisponibles: [90, 180],
}

export function cdtDraft(bankId: string, overrides: Partial<CdtDraft> = {}): CdtDraft {
  return {
    bankId,
    montoInvertido: 1_000_000,
    tasaEA: 0.1,
    plazoDias: 180,
    fechaApertura: '2026-01-01',
    periodicidadPago: 'al_vencimiento',
    baseDias: 360,
    renovacionAutomatica: false,
    ...overrides,
  }
}

async function expectStorageError(promise: Promise<unknown>, code: StorageError['code']) {
  const error: unknown = await promise.then(
    () => null,
    (e: unknown) => e,
  )
  expect(error).toBeInstanceOf(StorageError)
  expect((error as StorageError).code).toBe(code)
}

/**
 * Suite de contrato: todo proveedor (local, Supabase, Neon) debe pasarla.
 * `makeStorage` debe devolver un almacenamiento VACÍO en cada llamada.
 */
export function describeStorageContract(
  name: string,
  makeStorage: () => AppStorage | Promise<AppStorage>,
) {
  describe(`contrato de almacenamiento: ${name}`, () => {
    let storage: AppStorage

    beforeEach(async () => {
      storage = await makeStorage()
    })

    describe('bancos', () => {
      it('crea, lee, actualiza y lista', async () => {
        const bank = await storage.banks.create(bankDraft)
        expect(bank).toMatchObject(bankDraft)
        expect(bank.id).not.toBe('')
        expect(await storage.banks.get(bank.id)).toEqual(bank)

        const updated = await storage.banks.update(bank.id, { ...bankDraft, tasaEA: 0.12 })
        expect(updated.tasaEA).toBe(0.12)
        expect(await storage.banks.list()).toEqual([updated])
      })

      it('get devuelve null si no existe; update/remove lanzan not_found', async () => {
        expect(await storage.banks.get('nope')).toBeNull()
        await expectStorageError(storage.banks.update('nope', bankDraft), 'not_found')
        await expectStorageError(storage.banks.remove('nope'), 'not_found')
      })

      it('rechaza datos inválidos', async () => {
        await expectStorageError(
          storage.banks.create({ ...bankDraft, color: 'verde' }),
          'invalid_data',
        )
      })

      it('no borra un banco con CDT asociados', async () => {
        const bank = await storage.banks.create(bankDraft)
        await storage.cdts.create(cdtDraft(bank.id))
        await expectStorageError(storage.banks.remove(bank.id), 'conflict')
      })

      it('devuelve copias: mutar el resultado no altera lo guardado', async () => {
        const bank = await storage.banks.create(bankDraft)
        bank.plazosDisponibles.push(999)
        expect((await storage.banks.get(bank.id))?.plazosDisponibles).toEqual([90, 180])
      })
    })

    describe('CDT', () => {
      let bankId: string
      beforeEach(async () => {
        bankId = (await storage.banks.create(bankDraft)).id
      })

      it('crea derivando vencimiento y estado activo', async () => {
        const cdt = await storage.cdts.create(cdtDraft(bankId))
        expect(cdt).toMatchObject({ estado: 'activo', fechaVencimiento: '2026-06-30' })
        expect(await storage.cdts.get(cdt.id)).toEqual(cdt)
      })

      it('valida reglas de negocio y que el banco exista', async () => {
        await expectStorageError(
          storage.cdts.create(cdtDraft(bankId, { montoInvertido: 0 })),
          'invalid_data',
        )
        await expectStorageError(storage.cdts.create(cdtDraft('no-existe')), 'invalid_data')
      })

      it('lista por apertura descendente y filtra por banco y estado', async () => {
        const otroBanco = (await storage.banks.create({ ...bankDraft, nombre: 'Otro' })).id
        const viejo = await storage.cdts.create(cdtDraft(bankId, { fechaApertura: '2025-01-01' }))
        const nuevo = await storage.cdts.create(
          cdtDraft(otroBanco, { fechaApertura: '2026-05-01' }),
        )
        const cancelado = await storage.cdts.create(
          cdtDraft(bankId, { fechaApertura: '2026-03-01', estado: 'cancelado' }),
        )

        expect((await storage.cdts.list()).map((c) => c.id)).toEqual([
          nuevo.id,
          cancelado.id,
          viejo.id,
        ])
        expect((await storage.cdts.list({ bankId })).map((c) => c.id)).toEqual([
          cancelado.id,
          viejo.id,
        ])
        expect((await storage.cdts.list({ estado: 'activo' })).map((c) => c.id)).toEqual([
          nuevo.id,
          viejo.id,
        ])
      })

      it('update recalcula el vencimiento y conserva la cadena de renovación', async () => {
        const cdt = await storage.cdts.create(cdtDraft(bankId))
        const { nuevo } = await storage.cdts.renew(cdt.id, {})
        const editado = await storage.cdts.update(
          nuevo.id,
          cdtDraft(bankId, { plazoDias: 90, fechaApertura: '2026-07-01', renovadoDesde: 'otro' }),
        )
        expect(editado).toMatchObject({
          id: nuevo.id,
          fechaVencimiento: '2026-09-29',
          estado: 'activo',
          renovadoDesde: cdt.id,
        })
      })

      it('renueva en una sola operación', async () => {
        const cdt = await storage.cdts.create(cdtDraft(bankId))
        const { anterior, nuevo } = await storage.cdts.renew(cdt.id, { aporteAdicional: 100_000 })
        expect(anterior.estado).toBe('renovado')
        expect(nuevo).toMatchObject({
          montoInvertido: 1_000_000 + 46_857 + 100_000,
          renovadoDesde: cdt.id,
          fechaApertura: '2026-06-30',
        })
        expect(await storage.cdts.get(cdt.id)).toEqual(anterior)
        expect(await storage.cdts.get(nuevo.id)).toEqual(nuevo)
      })

      it('no renueva un CDT cancelado ni deja datos a medias', async () => {
        const cdt = await storage.cdts.create(cdtDraft(bankId, { estado: 'cancelado' }))
        await expectStorageError(storage.cdts.renew(cdt.id, {}), 'invalid_data')
        expect(await storage.cdts.list()).toHaveLength(1)
      })

      it('elimina', async () => {
        const cdt = await storage.cdts.create(cdtDraft(bankId))
        await storage.cdts.remove(cdt.id)
        expect(await storage.cdts.get(cdt.id)).toBeNull()
        await expectStorageError(storage.cdts.remove(cdt.id), 'not_found')
      })
    })

    describe('ajustes', () => {
      it('devuelve valores por defecto y guarda cambios', async () => {
        expect(await storage.settings.get()).toEqual(SETTINGS_POR_DEFECTO)
        const nuevos = { inflacionAnual: 0.052, aporteMensual: 1_000_000, metaAhorro: 50_000_000 }
        expect(await storage.settings.save(nuevos)).toEqual(nuevos)
        expect(await storage.settings.get()).toEqual(nuevos)
      })

      it('rechaza ajustes inválidos', async () => {
        await expectStorageError(
          storage.settings.save({ inflacionAnual: 0.05, aporteMensual: -1, metaAhorro: 0 }),
          'invalid_data',
        )
      })
    })

    describe('respaldo', () => {
      it('exportar e importar es un viaje de ida y vuelta', async () => {
        const bank = await storage.banks.create(bankDraft)
        await storage.cdts.create(cdtDraft(bank.id))
        await storage.settings.save({ inflacionAnual: 0.06, aporteMensual: 1, metaAhorro: 2 })
        const backup = await storage.data.exportAll()
        expect(backup).toMatchObject({ app: 'invens-cdt', version: 1 })

        await storage.data.clear()
        expect(await storage.cdts.list()).toEqual([])

        expect(await storage.data.importAll(JSON.parse(JSON.stringify(backup)))).toEqual({
          banks: 1,
          cdts: 1,
        })
        const again = await storage.data.exportAll()
        expect({ ...again, exportadoEn: '' }).toEqual({ ...backup, exportadoEn: '' })
      })

      it('rechaza respaldos inválidos sin tocar los datos', async () => {
        const bank = await storage.banks.create(bankDraft)
        await expectStorageError(storage.data.importAll({ hola: 'mundo' }), 'invalid_data')
        const backup = await storage.data.exportAll()
        await expectStorageError(
          storage.data.importAll({ ...backup, cdts: [{ ...cdtDraft('fantasma'), id: 'x' }] }),
          'invalid_data',
        )
        expect(await storage.banks.list()).toEqual([bank])
      })

      it('merge agrega o reemplaza por id sin borrar lo demás', async () => {
        const mio = await storage.banks.create(bankDraft)
        const ejemplo = { ...bankDraft, id: 'ejemplo-1', nombre: 'Ejemplo' }
        await storage.data.merge({ banks: [ejemplo], cdts: [] })
        await storage.data.merge({ banks: [{ ...ejemplo, tasaEA: 0.2 }], cdts: [] })
        const banks = await storage.banks.list()
        expect(banks).toHaveLength(2)
        expect(banks.find((b) => b.id === mio.id)).toEqual(mio)
        expect(banks.find((b) => b.id === 'ejemplo-1')?.tasaEA).toBe(0.2)
      })
    })
  })
}
