import { createBrowserRouter, type RouteObject } from 'react-router'
import type { ModuleRegistry } from '@/shared/modules'
import { AppLayout } from './layout/AppLayout'
import { NotFoundPage } from './layout/NotFoundPage'
import { PageSkeleton } from './layout/PageSkeleton'
import { RouteError } from './layout/RouteError'

/** Árbol de rutas: layout principal + rutas aportadas por los módulos. */
export function buildRoutes(registry: ModuleRegistry): RouteObject[] {
  return [
    {
      path: '/',
      Component: AppLayout,
      HydrateFallback: PageSkeleton,
      ErrorBoundary: RouteError,
      children: [...registry.routes, { path: '*', Component: NotFoundPage }],
    },
  ]
}

export function createAppRouter(registry: ModuleRegistry) {
  return createBrowserRouter(buildRoutes(registry))
}
