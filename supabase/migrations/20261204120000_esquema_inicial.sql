-- ─────────────────────────────────────────────────────────────────────────────
-- Mis CDT · Esquema inicial (Supabase / PostgreSQL)
-- Tablas banks, cdts y user_settings, aisladas por usuario con RLS.
-- Convenciones:
--   · Montos en pesos enteros (bigint).
--   · Tasas en PORCENTAJE numeric(7,4): 10,5 % se guarda como 10.5000.
--     (El dominio usa fracciones; el repositorio convierte.)
--   · Ids de texto generados por el cliente, únicos por usuario (PK compuesta),
--     para conservar los ids de respaldos y de los datos de ejemplo.
-- Nunca modifiques el esquema a mano: crea una migración nueva.
-- ─────────────────────────────────────────────────────────────────────────────

-- Marca de tiempo de actualización ────────────────────────────────────────────
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- Bancos ────────────────────────────────────────────────────────────────────
create table public.banks (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null check (char_length(id) between 1 and 100),
  nombre text not null check (char_length(btrim(nombre)) between 1 and 80),
  color text not null check (color ~ '^#[0-9a-fA-F]{6}$'),
  tasa_ea numeric(7, 4) not null check (tasa_ea >= 0 and tasa_ea <= 100),
  fecha_actualizacion_tasa date not null,
  monto_minimo bigint not null default 0 check (monto_minimo >= 0),
  plazos_disponibles integer[] not null default '{}'
    check (cardinality(plazos_disponibles) <= 50),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- La PK empieza por user_id: sirve también como índice (user_id).
  primary key (user_id, id)
);

comment on table public.banks is 'Catálogo de bancos de cada usuario con la tasa E.A. que le ofrecen.';
comment on column public.banks.tasa_ea is 'Tasa efectiva anual en porcentaje (10.5 = 10,5 %).';

create trigger banks_updated_at
  before update on public.banks
  for each row execute function public.set_updated_at();

-- CDT ───────────────────────────────────────────────────────────────────────
create table public.cdts (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null check (char_length(id) between 1 and 100),
  bank_id text not null,
  monto_invertido bigint not null check (monto_invertido > 0),
  tasa_ea numeric(7, 4) not null check (tasa_ea > 0 and tasa_ea <= 100),
  plazo_dias integer not null check (plazo_dias between 1 and 3650),
  fecha_apertura date not null,
  fecha_vencimiento date not null,
  periodicidad_pago text not null
    check (periodicidad_pago in ('mensual', 'trimestral', 'semestral', 'al_vencimiento')),
  base_dias smallint not null default 360 check (base_dias in (360, 365)),
  estado text not null default 'activo'
    check (estado in ('activo', 'vencido', 'renovado', 'cancelado')),
  renovacion_automatica boolean not null default false,
  renovado_desde text,
  notas text check (char_length(notas) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, id),
  -- No se puede borrar un banco con CDT (el repositorio lo reporta como conflicto).
  foreign key (user_id, bank_id) references public.banks (user_id, id)
    on update cascade on delete restrict,
  -- El vencimiento siempre es apertura + plazo (regla del dominio).
  constraint cdts_vencimiento_consistente
    check (fecha_vencimiento = fecha_apertura + plazo_dias)
);

comment on table public.cdts is 'CDT de cada usuario. Montos en pesos enteros; tasa en porcentaje.';
comment on column public.cdts.renovado_desde is 'Id del CDT que se renovó para crear este (sin FK: el historial tolera borrados).';

create index cdts_user_estado_idx on public.cdts (user_id, estado);
create index cdts_user_apertura_idx on public.cdts (user_id, fecha_apertura desc);
create index cdts_user_bank_idx on public.cdts (user_id, bank_id);

create trigger cdts_updated_at
  before update on public.cdts
  for each row execute function public.set_updated_at();

-- Ajustes ───────────────────────────────────────────────────────────────────
create table public.user_settings (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  inflacion_anual numeric(7, 4) not null default 5 check (inflacion_anual > -50 and inflacion_anual <= 500),
  aporte_mensual bigint not null default 0 check (aporte_mensual >= 0),
  meta_ahorro bigint not null default 0 check (meta_ahorro >= 0),
  updated_at timestamptz not null default now()
);

comment on column public.user_settings.inflacion_anual is 'Inflación anual en porcentaje (5.2 = 5,2 %).';

create trigger user_settings_updated_at
  before update on public.user_settings
  for each row execute function public.set_updated_at();

-- Seguridad: RLS en todas las tablas ────────────────────────────────────────
-- Cada usuario solo ve y modifica sus filas: user_id = auth.uid().
-- `(select auth.uid())` se evalúa una vez por consulta (recomendación de Supabase).
alter table public.banks enable row level security;
alter table public.cdts enable row level security;
alter table public.user_settings enable row level security;

create policy "banks: dueño" on public.banks
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "cdts: dueño" on public.cdts
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "user_settings: dueño" on public.user_settings
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- Sin sesión no hay acceso; con sesión, solo lo que permite RLS.
revoke all on public.banks, public.cdts, public.user_settings from anon;
grant select, insert, update, delete on public.banks, public.cdts, public.user_settings to authenticated;

-- Operaciones atómicas (SECURITY INVOKER: respetan RLS) ─────────────────────

-- Renovar: marca el anterior como 'renovado' e inserta el nuevo en una sola
-- transacción. El nuevo CDT lo calcula el dominio (capital + intereses netos + aporte).
create or replace function public.renew_cdt(p_old_id text, p_new jsonb)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  update public.cdts
     set estado = 'renovado'
   where user_id = auth.uid()
     and id = p_old_id
     and estado in ('activo', 'vencido');

  if not found then
    raise exception 'renovacion_estado_invalido'
      using errcode = '22023', detail = 'Solo se renueva un CDT activo o vencido.';
  end if;

  insert into public.cdts (
    id, bank_id, monto_invertido, tasa_ea, plazo_dias, fecha_apertura,
    fecha_vencimiento, periodicidad_pago, base_dias, estado,
    renovacion_automatica, renovado_desde, notas
  )
  select r.id, r.bank_id, r.monto_invertido, r.tasa_ea, r.plazo_dias, r.fecha_apertura,
         r.fecha_vencimiento, r.periodicidad_pago, r.base_dias, 'activo',
         r.renovacion_automatica, p_old_id, r.notas
    from jsonb_populate_record(null::public.cdts, p_new) as r;
end;
$$;

-- Escribe bancos y CDT de un documento JSON (upsert por id).
create or replace function public.upsert_user_data(p_data jsonb)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  insert into public.banks (
    id, nombre, color, tasa_ea, fecha_actualizacion_tasa, monto_minimo, plazos_disponibles
  )
  select r.id, r.nombre, r.color, r.tasa_ea, r.fecha_actualizacion_tasa,
         r.monto_minimo, r.plazos_disponibles
    from jsonb_populate_recordset(null::public.banks, coalesce(p_data -> 'banks', '[]')) as r
  on conflict (user_id, id) do update set
    nombre = excluded.nombre,
    color = excluded.color,
    tasa_ea = excluded.tasa_ea,
    fecha_actualizacion_tasa = excluded.fecha_actualizacion_tasa,
    monto_minimo = excluded.monto_minimo,
    plazos_disponibles = excluded.plazos_disponibles;

  insert into public.cdts (
    id, bank_id, monto_invertido, tasa_ea, plazo_dias, fecha_apertura,
    fecha_vencimiento, periodicidad_pago, base_dias, estado,
    renovacion_automatica, renovado_desde, notas
  )
  select r.id, r.bank_id, r.monto_invertido, r.tasa_ea, r.plazo_dias, r.fecha_apertura,
         r.fecha_vencimiento, r.periodicidad_pago, r.base_dias, r.estado,
         r.renovacion_automatica, r.renovado_desde, r.notas
    from jsonb_populate_recordset(null::public.cdts, coalesce(p_data -> 'cdts', '[]')) as r
  on conflict (user_id, id) do update set
    bank_id = excluded.bank_id,
    monto_invertido = excluded.monto_invertido,
    tasa_ea = excluded.tasa_ea,
    plazo_dias = excluded.plazo_dias,
    fecha_apertura = excluded.fecha_apertura,
    fecha_vencimiento = excluded.fecha_vencimiento,
    periodicidad_pago = excluded.periodicidad_pago,
    base_dias = excluded.base_dias,
    estado = excluded.estado,
    renovacion_automatica = excluded.renovacion_automatica,
    renovado_desde = excluded.renovado_desde,
    notas = excluded.notas;
end;
$$;

-- Borra todos los datos del usuario actual.
create or replace function public.clear_user_data()
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  delete from public.cdts where user_id = auth.uid();
  delete from public.banks where user_id = auth.uid();
  delete from public.user_settings where user_id = auth.uid();
end;
$$;

-- Reemplaza TODOS los datos del usuario por los de un respaldo, atómicamente.
create or replace function public.replace_user_data(p_data jsonb)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  perform public.clear_user_data();
  perform public.upsert_user_data(p_data);

  if p_data ? 'settings' then
    insert into public.user_settings (inflacion_anual, aporte_mensual, meta_ahorro)
    select r.inflacion_anual, r.aporte_mensual, r.meta_ahorro
      from jsonb_populate_record(null::public.user_settings, p_data -> 'settings') as r;
  end if;
end;
$$;

revoke all on function public.renew_cdt(text, jsonb) from public, anon;
revoke all on function public.upsert_user_data(jsonb) from public, anon;
revoke all on function public.clear_user_data() from public, anon;
revoke all on function public.replace_user_data(jsonb) from public, anon;
grant execute on function public.renew_cdt(text, jsonb) to authenticated;
grant execute on function public.upsert_user_data(jsonb) to authenticated;
grant execute on function public.clear_user_data() to authenticated;
grant execute on function public.replace_user_data(jsonb) to authenticated;
