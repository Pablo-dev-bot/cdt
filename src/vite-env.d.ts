/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_DB_PROVIDER?: string
  readonly VITE_SUPABASE_URL?: string
  readonly VITE_SUPABASE_ANON_KEY?: string
  readonly VITE_CLERK_PUBLISHABLE_KEY?: string
  readonly VITE_API_BASE_URL?: string
  readonly VITE_FF_SIMULATOR?: string
  readonly VITE_FF_AUTH?: string
  readonly VITE_FF_DEBUG_PANEL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
