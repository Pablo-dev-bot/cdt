import { createClient } from '@supabase/supabase-js'
import { describe, it } from 'vitest'
import type { Database } from '../../supabase/database.types'
import { createSupabaseStorage } from '../supabase/supabaseProvider'
import { describeStorageContract } from './storageContract'

/**
 * Prueba de integración contra un proyecto REAL de Supabase con la misma suite
 * de contrato que pasa el proveedor local. Solo corre si defines (en la
 * terminal, no en .env con prefijo VITE_):
 *   SUPABASE_TEST_URL, SUPABASE_TEST_ANON_KEY,
 *   SUPABASE_TEST_EMAIL, SUPABASE_TEST_PASSWORD
 * ⚠ Usa una cuenta EXCLUSIVA de pruebas: la suite BORRA todos sus datos.
 * Ejecución: npm run test:supabase
 */
const vars =
  (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env ?? {}
const url = vars['SUPABASE_TEST_URL']
const anonKey = vars['SUPABASE_TEST_ANON_KEY']
const email = vars['SUPABASE_TEST_EMAIL']
const password = vars['SUPABASE_TEST_PASSWORD']
const enabled = Boolean(url && anonKey && email && password)

if (enabled && url && anonKey && email && password) {
  const client = createClient<Database>(url, anonKey, { auth: { persistSession: false } })
  let signedIn: Promise<void> | null = null
  const ensureSession = () => {
    signedIn ??= client.auth.signInWithPassword({ email, password }).then(({ error }) => {
      if (error) throw new Error(`No se pudo ingresar con el usuario de prueba: ${error.message}`)
    })
    return signedIn
  }

  describeStorageContract('Supabase (proyecto real)', async () => {
    await ensureSession()
    const storage = createSupabaseStorage({ client })
    await storage.data.clear()
    return storage
  })
} else {
  describe('contrato de almacenamiento: Supabase (proyecto real)', () => {
    it.skip('define SUPABASE_TEST_* para ejecutarla (ver comentario del archivo)', () => undefined)
  })
}
