import { describe, expect, it } from 'vitest'
import {
  calcularRendimientoCdt,
  diasParaVencimiento,
  generarAlertas,
  SETTINGS_POR_DEFECTO,
} from '@/domain/finance'
import { cdtInvestmentType, validarCdt } from '@/domain/investments'
import { dataSnapshotSchema } from '@/shared/schemas'
import { createMemoryKeyValueStore } from '../local/keyValueStore'
import { createLocalStorage } from '../local/localStorageProvider'
import { buildSeed, esDatoDeEjemplo } from '../seed'

const hoy = '2026-12-04'

describe('datos de ejemplo', () => {
  const seed = buildSeed(hoy)

  it('tiene 3 bancos ficticios y 4 CDT, todos marcados como ejemplo', () => {
    expect(seed.banks).toHaveLength(3)
    expect(seed.cdts).toHaveLength(4)
    expect(seed.banks.every((b) => b.nombre.startsWith('Banco Ejemplo'))).toBe(true)
    expect([...seed.banks, ...seed.cdts].every((x) => esDatoDeEjemplo(x.id))).toBe(true)
  })

  it('cumple los esquemas y las reglas de negocio', () => {
    expect(dataSnapshotSchema.safeParse({ ...seed, settings: SETTINGS_POR_DEFECTO }).success).toBe(
      true,
    )
    for (const { id, fechaVencimiento, estado, ...draft } of seed.cdts) {
      expect(validarCdt(draft)).toEqual([])
    }
  })

  it('incluye una renovación: capital = anterior + netos + aporte', () => {
    const [anterior, nuevo] = seed.cdts
    expect(anterior?.estado).toBe('renovado')
    expect(nuevo?.renovadoDesde).toBe(anterior?.id)
    if (!anterior || !nuevo) throw new Error('faltan CDT')
    expect(nuevo.montoInvertido).toBe(
      anterior.montoInvertido + calcularRendimientoCdt(anterior).neto + 100_000,
    )
    expect(diasParaVencimiento(nuevo, hoy)).toBe(5)
  })

  it('genera alertas de vencimiento próximo y tasa desactualizada', () => {
    const alertas = generarAlertas({
      posiciones: seed.cdts.map((c) => cdtInvestmentType.resumir(c, hoy)),
      bancos: seed.banks,
      settings: SETTINGS_POR_DEFECTO,
      hoy,
    })
    expect(alertas.map((a) => a.tipo).sort()).toEqual([
      'tasa_desactualizada',
      'vencimiento_proximo',
    ])
  })

  it('se puede cargar dos veces sin duplicar (merge por id)', async () => {
    const storage = createLocalStorage({ store: createMemoryKeyValueStore() })
    await storage.data.merge(seed)
    await storage.data.merge(seed)
    expect(await storage.cdts.list()).toHaveLength(4)
    expect(await storage.banks.list()).toHaveLength(3)
  })
})
