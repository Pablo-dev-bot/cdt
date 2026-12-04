import { RouterProvider } from 'react-router'
import { useCrossTabSync } from '@/features/settings'
import { ModuleRegistryProvider } from '@/shared/modules'
import { registry } from './modules'
import { createAppRouter } from './router'

const router = createAppRouter(registry)

export function App() {
  useCrossTabSync()

  return (
    <ModuleRegistryProvider registry={registry}>
      <RouterProvider router={router} />
    </ModuleRegistryProvider>
  )
}
