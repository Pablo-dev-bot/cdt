import { featureFlags } from '@/shared/config'
import type { AppModule } from '@/shared/modules'

/** Solo se registra con un proveedor remoto (Supabase/Neon) o con VITE_FF_AUTH=true. */
export const authModule: AppModule = {
  id: 'auth',
  enabled: featureFlags.auth,
  routes: [
    {
      path: 'ingresar',
      lazy: async () => ({ Component: (await import('./components/SignInPage')).SignInPage }),
    },
  ],
  navItems: [],
  widgets: [],
}

export { AuthGate, SIGN_IN_PATH } from './components/AuthGate'
export { AccountCard } from './components/AccountCard'
export {
  authStore,
  useAuthStore,
  createAuthStore,
  type AuthState,
  type AuthStatus,
} from './store/authStore'
