import { useEffect, useMemo, useSyncExternalStore } from 'react'
import { hoyIso } from '@/domain/finance'
import { useBanks } from '@/features/banks'
import { useSettings } from '@/features/settings'
import { usePortfolioSources } from '@/shared/modules'
import { combinedStatus, combineSources } from '../lib/combineSources'
import { buildPortfolioData, type PortfolioData } from '../lib/portfolioData'

export interface PortfolioState {
  status: 'loading' | 'ready' | 'error'
  error: unknown
  reload: () => void
  data: PortfolioData | null
}

/** Combina todas las fuentes registradas + bancos + ajustes y calcula el dashboard. */
export function usePortfolioData(): PortfolioState {
  const sources = usePortfolioSources()
  const combined = useMemo(() => combineSources(sources), [sources])
  const states = useSyncExternalStore(combined.subscribe, combined.getSnapshot)
  const banks = useBanks()
  const settings = useSettings()

  useEffect(() => {
    for (const source of sources) void source.load()
  }, [sources])

  const all = [...states, { status: banks.status, error: banks.error }, settings]
  const status = combinedStatus(all)
  const error = all.find((s) => s.status === 'error')?.error ?? null

  const reload = () => {
    for (const source of sources) void source.reload()
    void banks.reload()
    void settings.reload()
  }

  if (status !== 'ready')
    return { status: status === 'error' ? 'error' : 'loading', error, reload, data: null }

  const hoy = hoyIso()
  const paths = new Map<string, string>()
  const posiciones = sources.flatMap((source) =>
    source.getPosiciones(hoy).map((p) => {
      paths.set(p.id, source.detailPath(p.id))
      return p
    }),
  )

  return {
    status,
    error: null,
    reload,
    data: buildPortfolioData({
      posiciones,
      banks: banks.banks,
      settings: settings.settings,
      hoy,
      detailPath: (id) => paths.get(id) ?? '/',
    }),
  }
}
