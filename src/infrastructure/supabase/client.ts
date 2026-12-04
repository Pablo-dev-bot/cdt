import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { env } from '@/shared/config'
import { StorageError } from '../storage/errors'
import type { Database } from './database.types'

export type AppSupabaseClient = SupabaseClient<Database>

let client: AppSupabaseClient | null = null

/**
 * Cliente único de Supabase (comparte la sesión entre datos y autenticación).
 * Solo usa la URL y la anon key: la service_role key NUNCA va en el frontend.
 */
export function getSupabaseClient(): AppSupabaseClient {
  if (client) return client
  const url = env.VITE_SUPABASE_URL?.trim()
  const anonKey = env.VITE_SUPABASE_ANON_KEY?.trim()
  if (!url || !anonKey) {
    throw new StorageError(
      'not_configured',
      'Faltan VITE_SUPABASE_URL o VITE_SUPABASE_ANON_KEY en .env.local',
    )
  }
  client = createClient<Database>(url, anonKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  })
  return client
}
