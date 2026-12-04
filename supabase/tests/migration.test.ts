// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { PGlite } from '@electric-sql/pglite'
import { beforeAll, describe, expect, it } from 'vitest'

/**
 * Prueba las migraciones en PostgreSQL embebido (PGlite), sin red ni Docker.
 * Se simula lo mínimo de Supabase: esquema `auth`, `auth.uid()` (lee el
 * claim `sub` como hace Supabase) y los roles `anon` y `authenticated`.
 */

const MIGRATIONS = fileURLToPath(new URL('../migrations', import.meta.url))
const USER_A = '11111111-1111-1111-1111-111111111111'
const USER_B = '22222222-2222-2222-2222-222222222222'

const SUPABASE_STUB = `
  create schema auth;
  create table auth.users (id uuid primary key);
  create function auth.uid() returns uuid language sql stable as $$
    select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
  $$;
  create role anon nologin;
  create role authenticated nologin;
  grant usage on schema public, auth to anon, authenticated;
  insert into auth.users values ('${USER_A}'), ('${USER_B}');
`

let db: PGlite

async function as(role: 'authenticated' | 'anon', userId?: string) {
  await db.exec('reset role')
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [userId ?? ''])
  await db.exec(`set role ${role}`)
}

async function count(table: string): Promise<number> {
  const r = await db.query<{ n: number }>(`select count(*)::int as n from public.${table}`)
  return r.rows[0]?.n ?? -1
}

async function errorCode(sql: string, params: unknown[] = []): Promise<string | null> {
  try {
    await db.query(sql, params)
    return null
  } catch (error) {
    return (error as { code?: string }).code ?? 'unknown'
  }
}

const insertBank = (id: string, tasa = 10) =>
  db.query(
    `insert into public.banks (id, nombre, color, tasa_ea, fecha_actualizacion_tasa, plazos_disponibles)
     values ($1, $2, '#257de0', $3, '2026-12-01', '{180}')`,
    [id, `Banco ${id}`, tasa],
  )

const insertCdt = (id: string, bankId: string, estado = 'activo') =>
  db.query(
    `insert into public.cdts (id, bank_id, monto_invertido, tasa_ea, plazo_dias,
       fecha_apertura, fecha_vencimiento, periodicidad_pago, estado)
     values ($1, $2, 1000000, 10, 180, '2026-01-01', '2026-06-30', 'al_vencimiento', $3)`,
    [id, bankId, estado],
  )

beforeAll(async () => {
  db = new PGlite()
  await db.exec(SUPABASE_STUB)
  const files = readdirSync(MIGRATIONS)
    .filter((f) => f.endsWith('.sql'))
    .sort()
  for (const file of files) await db.exec(readFileSync(join(MIGRATIONS, file), 'utf8'))
})

describe('migraciones', () => {
  it('crean las tablas con RLS activo', async () => {
    await db.exec('reset role')
    const r = await db.query<{ relname: string; relrowsecurity: boolean }>(
      `select relname, relrowsecurity from pg_class
        where relname in ('banks', 'cdts', 'user_settings') order by relname`,
    )
    expect(r.rows).toEqual([
      { relname: 'banks', relrowsecurity: true },
      { relname: 'cdts', relrowsecurity: true },
      { relname: 'user_settings', relrowsecurity: true },
    ])
  })

  it('crean los índices pedidos', async () => {
    const r = await db.query<{ indexname: string }>(
      `select indexname from pg_indexes where tablename = 'cdts' order by indexname`,
    )
    expect(r.rows.map((x) => x.indexname)).toEqual(
      expect.arrayContaining(['cdts_pkey', 'cdts_user_estado_idx', 'cdts_user_apertura_idx']),
    )
  })
})

describe('RLS: cada usuario solo ve sus datos', () => {
  it('user_id se toma de la sesión y otro usuario no ve ni modifica', async () => {
    await as('authenticated', USER_A)
    await insertBank('ejemplo-banco-a')
    await insertCdt('c1', 'ejemplo-banco-a')
    expect(await count('banks')).toBe(1)

    await as('authenticated', USER_B)
    expect(await count('banks')).toBe(0)
    expect(await count('cdts')).toBe(0)
    const upd = await db.query(
      `update public.banks set nombre = 'hack' where id = 'ejemplo-banco-a'`,
    )
    expect(upd.affectedRows).toBe(0)
    // El mismo id de ejemplo puede existir para otro usuario (PK compuesta).
    await insertBank('ejemplo-banco-a')
    expect(await count('banks')).toBe(1)
  })

  it('no se puede escribir a nombre de otro usuario', async () => {
    await as('authenticated', USER_B)
    expect(
      await errorCode(
        `insert into public.banks (user_id, id, nombre, color, tasa_ea, fecha_actualizacion_tasa)
         values ($1, 'x', 'X', '#257de0', 10, '2026-12-01')`,
        [USER_A],
      ),
    ).toBe('42501')
  })

  it('sin sesión (anon) no hay acceso', async () => {
    await as('anon')
    expect(await errorCode('select * from public.banks')).toBe('42501')
    expect(await errorCode('select public.clear_user_data()')).toBe('42501')
  })
})

describe('restricciones de datos', () => {
  it('valida tasas, plazos, montos y el vencimiento', async () => {
    await as('authenticated', USER_A)
    expect(
      await errorCode(`update public.banks set tasa_ea = 150 where id = 'ejemplo-banco-a'`),
    ).toBe('23514')
    expect(await errorCode(`update public.cdts set plazo_dias = 0 where id = 'c1'`)).toBe('23514')
    expect(await errorCode(`update public.cdts set monto_invertido = 0 where id = 'c1'`)).toBe(
      '23514',
    )
    // El vencimiento debe ser apertura + plazo.
    expect(await errorCode(`update public.cdts set plazo_dias = 90 where id = 'c1'`)).toBe('23514')
    expect(
      await errorCode(
        `update public.cdts set plazo_dias = 90, fecha_vencimiento = '2026-04-01' where id = 'c1'`,
      ),
    ).toBeNull()
  })

  it('no permite borrar un banco con CDT (23001: restrict_violation)', async () => {
    await as('authenticated', USER_A)
    expect(await errorCode(`delete from public.banks where id = 'ejemplo-banco-a'`)).toBe('23001')
  })

  it('un CDT no puede apuntar a un banco de otro usuario', async () => {
    await as('authenticated', USER_A)
    await insertBank('solo-a')
    await as('authenticated', USER_B)
    expect(await errorCode(`select 1`)).toBeNull()
    const code = await (async () => {
      try {
        await insertCdt('cb', 'solo-a')
        return null
      } catch (e) {
        return (e as { code?: string }).code
      }
    })()
    expect(code).toBe('23503')
  })
})

describe('funciones atómicas', () => {
  const nuevo = {
    id: 'c2',
    bank_id: 'ejemplo-banco-a',
    monto_invertido: 1_046_857,
    tasa_ea: 10.5,
    plazo_dias: 180,
    fecha_apertura: '2026-06-30',
    fecha_vencimiento: '2026-12-27',
    periodicidad_pago: 'al_vencimiento',
    base_dias: 360,
    renovacion_automatica: false,
    notas: null,
  }

  it('renew_cdt marca el anterior y crea el nuevo con renovado_desde', async () => {
    await as('authenticated', USER_A)
    await db.query(
      `update public.cdts set plazo_dias = 180, fecha_vencimiento = '2026-06-30' where id = 'c1'`,
    )
    await db.query('select public.renew_cdt($1, $2)', ['c1', JSON.stringify(nuevo)])
    const r = await db.query<{ id: string; estado: string; renovado_desde: string | null }>(
      'select id, estado, renovado_desde from public.cdts order by id',
    )
    expect(r.rows).toEqual([
      { id: 'c1', estado: 'renovado', renovado_desde: null },
      { id: 'c2', estado: 'activo', renovado_desde: 'c1' },
    ])
  })

  it('renew_cdt falla sin dejar datos a medias si el CDT no es renovable', async () => {
    await as('authenticated', USER_A)
    const antes = await count('cdts')
    expect(
      await errorCode('select public.renew_cdt($1, $2)', [
        'c1',
        JSON.stringify({ ...nuevo, id: 'c3' }),
      ]),
    ).toBe('22023')
    expect(await count('cdts')).toBe(antes)
  })

  it('replace_user_data reemplaza todo y es atómico ante datos inválidos', async () => {
    await as('authenticated', USER_A)
    const data = {
      banks: [
        {
          id: 'b9',
          nombre: 'Nuevo',
          color: '#00b894',
          tasa_ea: 11,
          fecha_actualizacion_tasa: '2026-12-01',
          monto_minimo: 0,
          plazos_disponibles: [90],
        },
      ],
      cdts: [{ ...nuevo, id: 'n1', bank_id: 'b9', estado: 'activo', renovado_desde: null }],
      settings: { inflacion_anual: 5.2, aporte_mensual: 1_000_000, meta_ahorro: 50_000_000 },
    }
    // CDT inválido (monto 0): la función falla y no borra nada.
    const malo = { ...data, cdts: [{ ...data.cdts[0], monto_invertido: 0 }] }
    const antes = await count('cdts')
    expect(await errorCode('select public.replace_user_data($1)', [JSON.stringify(malo)])).toBe(
      '23514',
    )
    expect(await count('cdts')).toBe(antes)

    await db.query('select public.replace_user_data($1)', [JSON.stringify(data)])
    expect(await count('banks')).toBe(1)
    expect(await count('cdts')).toBe(1)
    const s = await db.query<{ aporte_mensual: string }>(
      'select aporte_mensual::text from public.user_settings',
    )
    expect(s.rows[0]?.aporte_mensual).toBe('1000000')

    // El otro usuario no se vio afectado.
    await as('authenticated', USER_B)
    expect(await count('banks')).toBe(1)
  })

  it('upsert_user_data actualiza por id sin duplicar y clear_user_data borra solo lo propio', async () => {
    await as('authenticated', USER_A)
    const payload = {
      banks: [
        {
          id: 'b9',
          nombre: 'Renombrado',
          color: '#00b894',
          tasa_ea: 12,
          fecha_actualizacion_tasa: '2026-12-02',
          monto_minimo: 0,
          plazos_disponibles: [],
        },
      ],
      cdts: [],
    }
    await db.query('select public.upsert_user_data($1)', [JSON.stringify(payload)])
    await db.query('select public.upsert_user_data($1)', [JSON.stringify(payload)])
    const r = await db.query<{ nombre: string }>('select nombre from public.banks')
    expect(r.rows).toEqual([{ nombre: 'Renombrado' }])

    await db.query('select public.clear_user_data()')
    expect(await count('banks')).toBe(0)
    expect(await count('cdts')).toBe(0)
    await as('authenticated', USER_B)
    expect(await count('banks')).toBe(1)
  })
})
