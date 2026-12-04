# 0006. Persistencia en Supabase con RLS, operaciones atómicas y carga diferida

- Estado: Aceptado
- Fecha: 2026-12-04

## Contexto

Con `VITE_DB_PROVIDER=supabase` el frontend debe guardar los datos en
PostgreSQL de Supabase, con cuentas de usuario (correo y contraseña) y sin que
un usuario pueda ver datos de otro. El modo local no debe pagar el peso de
supabase-js.

## Decisión

1. **Esquema** (`supabase/migrations/20261204120000_esquema_inicial.sql`):
   `banks`, `cdts` y `user_settings`, todas con `user_id` (`auth.uid()` por
   defecto). Los montos son `bigint` y las tasas `numeric(7,4)` en **porcentaje**.
   Los ids son de texto y únicos por usuario (PK compuesta `(user_id, id)`), lo
   que conserva los ids de los respaldos y de los datos de ejemplo. Índices:
   PK `(user_id, …)` (cubre `user_id`), `(user_id, estado)`,
   `(user_id, fecha_apertura)` y `(user_id, bank_id)`.
2. **Reglas en la base además del dominio**: CHECK de rangos, vencimiento =
   apertura + plazo, llave foránea `ON DELETE RESTRICT` de CDT a banco.
3. **RLS** en las tres tablas: `user_id = (select auth.uid())` para leer y
   escribir. `anon` no tiene permisos. El frontend solo usa la URL y la anon key.
4. **Operaciones atómicas** con funciones SQL `SECURITY INVOKER` (respetan RLS):
   `renew_cdt`, `replace_user_data` (importar respaldo), `upsert_user_data`
   (combinar o subir datos locales) y `clear_user_data`. El dominio calcula el CDT
   renovado; la base solo lo guarda en una transacción.
5. **Pruebas de la migración sin red**: PGlite (PostgreSQL embebido) aplica las
   migraciones sobre un esqueleto mínimo de Supabase (`auth.uid()` y roles) y
   verifica RLS, restricciones y atomicidad (`supabase/tests`). Al probar se
   descubrió que `ON DELETE RESTRICT` responde `23001`, no `23503`; el
   repositorio trata ambos como conflicto.
6. **Proveedor** (`infrastructure/storage/supabase`): implementa `AppStorage`,
   valida con Zod y el dominio antes de escribir y traduce los errores de
   PostgreSQL/PostgREST a `StorageError`. Las conversiones fila ↔ dominio
   (`storage/sql/rows.ts`) se comparten con Neon (fase 8).
7. **Autenticación** (`infrastructure/auth`): interfaz `AuthService` y su
   implementación con Supabase Auth. La UI (`features/auth`) no conoce Supabase.
   `AuthGate` exige sesión con un proveedor remoto, solo redirige a rutas
   internas tras ingresar y vacía los stores al cambiar de usuario.
8. **Carga diferida**: proveedor y autenticación se importan en la primera
   operación (`lazyStorage`). En modo local supabase-js nunca se descarga.
9. **Migración de datos locales**: en Ajustes, con un proveedor remoto, se ofrece
   subir a la cuenta los datos que estaban en este navegador (sin borrarlos).

## Consecuencias

- (+) El aislamiento entre usuarios lo impone la base (RLS), no el frontend.
- (+) La misma suite de contrato valida local y Supabase (`npm run test:supabase`
  con una cuenta de prueba).
- (−) `database.types.ts` se mantiene a mano; si cambia el esquema hay que
  regenerarlo con `supabase gen types`.
- (−) Plan gratuito: el proyecto se pausa tras una semana sin uso y no tiene
  respaldos automáticos; conviene exportar respaldos JSON con frecuencia.
