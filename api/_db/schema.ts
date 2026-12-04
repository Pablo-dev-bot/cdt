import { sql } from 'drizzle-orm'
import {
  bigint,
  boolean,
  check,
  date,
  foreignKey,
  index,
  integer,
  numeric,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
} from 'drizzle-orm/pg-core'

/**
 * Esquema de Neon (PostgreSQL). Mismas reglas que la migración de Supabase,
 * pero `user_id` es el id del usuario de Clerk (texto, p. ej. "user_2abc…")
 * y el aislamiento lo hace la API filtrando SIEMPRE por user_id.
 * Montos: pesos enteros (bigint). Tasas: porcentaje numeric(7,4).
 * Cambios de esquema: edita este archivo y ejecuta `npm run db:generate`.
 */

const timestamps = {
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
}

export const banks = pgTable(
  'banks',
  {
    userId: text('user_id').notNull(),
    id: text('id').notNull(),
    nombre: text('nombre').notNull(),
    color: text('color').notNull(),
    tasaEa: numeric('tasa_ea', { precision: 7, scale: 4, mode: 'number' }).notNull(),
    fechaActualizacionTasa: date('fecha_actualizacion_tasa', { mode: 'string' }).notNull(),
    montoMinimo: bigint('monto_minimo', { mode: 'number' }).notNull().default(0),
    plazosDisponibles: integer('plazos_disponibles')
      .array()
      .notNull()
      .default(sql`'{}'`),
    ...timestamps,
  },
  (t) => [
    // La PK empieza por user_id: sirve también como índice (user_id).
    primaryKey({ name: 'banks_pkey', columns: [t.userId, t.id] }),
    check('banks_id_len', sql`char_length(${t.id}) between 1 and 100`),
    check('banks_nombre_len', sql`char_length(btrim(${t.nombre})) between 1 and 80`),
    check('banks_color_hex', sql`${t.color} ~ '^#[0-9a-fA-F]{6}$'`),
    check('banks_tasa_rango', sql`${t.tasaEa} >= 0 and ${t.tasaEa} <= 100`),
    check('banks_monto_minimo', sql`${t.montoMinimo} >= 0`),
    check('banks_plazos_max', sql`cardinality(${t.plazosDisponibles}) <= 50`),
  ],
)

export const cdts = pgTable(
  'cdts',
  {
    userId: text('user_id').notNull(),
    id: text('id').notNull(),
    bankId: text('bank_id').notNull(),
    montoInvertido: bigint('monto_invertido', { mode: 'number' }).notNull(),
    tasaEa: numeric('tasa_ea', { precision: 7, scale: 4, mode: 'number' }).notNull(),
    plazoDias: integer('plazo_dias').notNull(),
    fechaApertura: date('fecha_apertura', { mode: 'string' }).notNull(),
    fechaVencimiento: date('fecha_vencimiento', { mode: 'string' }).notNull(),
    periodicidadPago: text('periodicidad_pago').notNull(),
    baseDias: smallint('base_dias').notNull().default(360),
    estado: text('estado').notNull().default('activo'),
    renovacionAutomatica: boolean('renovacion_automatica').notNull().default(false),
    renovadoDesde: text('renovado_desde'),
    notas: text('notas'),
    ...timestamps,
  },
  (t) => [
    primaryKey({ name: 'cdts_pkey', columns: [t.userId, t.id] }),
    // No se puede borrar un banco con CDT (la API lo reporta como conflicto).
    foreignKey({
      name: 'cdts_bank_fk',
      columns: [t.userId, t.bankId],
      foreignColumns: [banks.userId, banks.id],
    })
      .onUpdate('cascade')
      .onDelete('restrict'),
    check('cdts_id_len', sql`char_length(${t.id}) between 1 and 100`),
    check('cdts_monto_positivo', sql`${t.montoInvertido} > 0`),
    check('cdts_tasa_rango', sql`${t.tasaEa} > 0 and ${t.tasaEa} <= 100`),
    check('cdts_plazo_rango', sql`${t.plazoDias} between 1 and 3650`),
    check(
      'cdts_periodicidad',
      sql`${t.periodicidadPago} in ('mensual', 'trimestral', 'semestral', 'al_vencimiento')`,
    ),
    check('cdts_base_dias', sql`${t.baseDias} in (360, 365)`),
    check('cdts_estado', sql`${t.estado} in ('activo', 'vencido', 'renovado', 'cancelado')`),
    check('cdts_notas_len', sql`char_length(${t.notas}) <= 500`),
    // El vencimiento siempre es apertura + plazo (regla del dominio).
    check(
      'cdts_vencimiento_consistente',
      sql`${t.fechaVencimiento} = ${t.fechaApertura} + ${t.plazoDias}`,
    ),
    index('cdts_user_estado_idx').on(t.userId, t.estado),
    index('cdts_user_apertura_idx').on(t.userId, t.fechaApertura.desc()),
    index('cdts_user_bank_idx').on(t.userId, t.bankId),
  ],
)

export const userSettings = pgTable(
  'user_settings',
  {
    userId: text('user_id').primaryKey(),
    inflacionAnual: numeric('inflacion_anual', { precision: 7, scale: 4, mode: 'number' })
      .notNull()
      .default(5),
    aporteMensual: bigint('aporte_mensual', { mode: 'number' }).notNull().default(0),
    metaAhorro: bigint('meta_ahorro', { mode: 'number' }).notNull().default(0),
    updatedAt: timestamps.updatedAt,
  },
  (t) => [
    check('settings_inflacion', sql`${t.inflacionAnual} > -50 and ${t.inflacionAnual} <= 500`),
    check('settings_aporte', sql`${t.aporteMensual} >= 0`),
    check('settings_meta', sql`${t.metaAhorro} >= 0`),
  ],
)
