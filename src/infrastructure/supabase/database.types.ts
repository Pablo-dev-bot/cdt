/**
 * Tipos de la base de Supabase (equivalentes a `supabase gen types typescript`).
 * Deben reflejar supabase/migrations. Si cambias el esquema, regenéralos con:
 *   npx supabase gen types typescript --project-id <id> > src/infrastructure/supabase/database.types.ts
 */
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export interface Database {
  public: {
    Tables: {
      banks: {
        Row: {
          user_id: string
          id: string
          nombre: string
          color: string
          tasa_ea: number
          fecha_actualizacion_tasa: string
          monto_minimo: number
          plazos_disponibles: number[]
          created_at: string
          updated_at: string
        }
        Insert: {
          user_id?: string
          id: string
          nombre: string
          color: string
          tasa_ea: number
          fecha_actualizacion_tasa: string
          monto_minimo?: number
          plazos_disponibles?: number[]
          created_at?: string
          updated_at?: string
        }
        Update: {
          user_id?: string
          id?: string
          nombre?: string
          color?: string
          tasa_ea?: number
          fecha_actualizacion_tasa?: string
          monto_minimo?: number
          plazos_disponibles?: number[]
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      cdts: {
        Row: {
          user_id: string
          id: string
          bank_id: string
          monto_invertido: number
          tasa_ea: number
          plazo_dias: number
          fecha_apertura: string
          fecha_vencimiento: string
          periodicidad_pago: string
          base_dias: number
          estado: string
          renovacion_automatica: boolean
          renovado_desde: string | null
          notas: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          user_id?: string
          id: string
          bank_id: string
          monto_invertido: number
          tasa_ea: number
          plazo_dias: number
          fecha_apertura: string
          fecha_vencimiento: string
          periodicidad_pago: string
          base_dias?: number
          estado?: string
          renovacion_automatica?: boolean
          renovado_desde?: string | null
          notas?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          user_id?: string
          id?: string
          bank_id?: string
          monto_invertido?: number
          tasa_ea?: number
          plazo_dias?: number
          fecha_apertura?: string
          fecha_vencimiento?: string
          periodicidad_pago?: string
          base_dias?: number
          estado?: string
          renovacion_automatica?: boolean
          renovado_desde?: string | null
          notas?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      user_settings: {
        Row: {
          user_id: string
          inflacion_anual: number
          aporte_mensual: number
          meta_ahorro: number
          updated_at: string
        }
        Insert: {
          user_id?: string
          inflacion_anual?: number
          aporte_mensual?: number
          meta_ahorro?: number
          updated_at?: string
        }
        Update: {
          user_id?: string
          inflacion_anual?: number
          aporte_mensual?: number
          meta_ahorro?: number
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: Record<string, never>
    Functions: {
      renew_cdt: { Args: { p_old_id: string; p_new: Json }; Returns: undefined }
      upsert_user_data: { Args: { p_data: Json }; Returns: undefined }
      replace_user_data: { Args: { p_data: Json }; Returns: undefined }
      clear_user_data: { Args: Record<string, never>; Returns: undefined }
    }
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}
