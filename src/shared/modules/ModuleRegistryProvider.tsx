import type { ReactNode } from 'react'
import { RegistryContext } from './context'
import type { ModuleRegistry } from './registry'

interface ModuleRegistryProviderProps {
  registry: ModuleRegistry
  children: ReactNode
}

export function ModuleRegistryProvider({ registry, children }: ModuleRegistryProviderProps) {
  return <RegistryContext value={registry}>{children}</RegistryContext>
}
