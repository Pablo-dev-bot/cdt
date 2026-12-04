import { authModule } from '@/features/auth'
import { banksModule } from '@/features/banks'
import { cdtModule } from '@/features/cdt'
import { dashboardModule } from '@/features/dashboard'
import { settingsModule } from '@/features/settings'
import { simulatorModule } from '@/features/simulator'
import { buildRegistry, type AppModule } from '@/shared/modules'

/**
 * Registro central de módulos. Para agregar una funcionalidad (p. ej. un nuevo
 * tipo de inversión): crea su feature, exporta su AppModule desde index.ts y
 * agrégalo a esta lista. Rutas, menú y widgets del dashboard se derivan solos.
 */
export const appModules: readonly AppModule[] = [
  dashboardModule,
  cdtModule,
  banksModule,
  simulatorModule,
  settingsModule,
  authModule,
]

export const registry = buildRegistry(appModules)
