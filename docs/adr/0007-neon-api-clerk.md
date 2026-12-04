# 0007. Neon: API REST v1 en Vercel con Hono, Drizzle y Clerk

- Estado: Aceptado
- Fecha: 2026-12-04

## Contexto

Con `VITE_DB_PROVIDER=neon` los datos viven en PostgreSQL de Neon. A diferencia de
Supabase, el navegador no puede hablar con la base: la cadena de conexión es un
secreto. Hace falta una API propia con autenticación. Se eligió **Clerk** para las
cuentas y **Vercel** para el despliegue.

## Decisión

1. **API REST versionada** (`/api/v1`) con Hono, en una función de Vercel
   (`api/v1.ts`). `vercel.json` reescribe `/api/v1/<ruta>` a
   `/api/v1?__ruta=<ruta>` y la entrada reconstruye la URL original. Además, las
   rutas del SPA van a `index.html`.
2. **Endpoints**: `banks`, `banks/:id`, `cdts` (filtros `bankId` y `estado`),
   `cdts/:id`, `cdts/:id/renovar`, `settings`, `data/export`, `data/import`,
   `data/merge`, `DELETE data` y `health`. Los errores siguen el formato
   `{ error: { code, message, details } }` con códigos HTTP (404, 409, 422, 401, 503).
3. **Autenticación**: el navegador usa el componente oficial de Clerk (ingreso,
   registro y verificación de correo, en español `esMX`) montado en `/ingresar`. Cada
   petición lleva `Authorization: Bearer <token de sesión>`. La API verifica el JWT
   con las claves públicas de Clerk (JWKS, RS256), el emisor (`CLERK_ISSUER`), la
   expiración y opcionalmente el origen (`azp`). El usuario sale del token (`sub`),
   **nunca del cliente**.
4. **Aislamiento**: el repositorio del servidor recibe el `userId` del token y
   filtra **todas** las consultas por él. Sin RLS, la protección es de la API: por
   eso hay pruebas de aislamiento entre usuarios.
5. **Datos**: Drizzle (`api/_db/schema.ts`) con las mismas reglas que Supabase
   (PK `(user_id, id)`, CHECK de rangos, vencimiento = apertura + plazo, FK
   `RESTRICT`, índices). `user_id` es texto (id de Clerk). Las migraciones las
   genera drizzle-kit (`npm run db:generate`) y se aplican con `npm run db:migrate`.
   Driver: `@neondatabase/serverless` con transacciones reales para renovar, importar,
   combinar y borrar. **Pool compartido** entre peticiones de la misma instancia (máx.
   5, cierre tras 60 s inactivo): medido contra Neon en `us-east-2`, abrir una conexión
   cuesta ~2 s y una consulta sobre una conexión abierta ~180 ms. La primera versión
   (un pool por petición) tardaba ~5 s en guardar ajustes; ahora ~0,2 s. Combinar datos
   hace dos upserts en bloque, no uno por fila.
6. **Reutilización**: la API usa el mismo dominio, los mismos esquemas Zod y las
   mismas conversiones fila ↔ dominio que el frontend. Como Vercel compila cada
   archivo sin resolver el alias `@/`, ese código compartido usa rutas relativas
   (lo exige el lint), y las carpetas internas de `api/` llevan `_` para que Vercel
   no las convierta en funciones.
7. **Inyección de dependencias** (`createApp({ verifyToken, withStorage })`):
   producción usa Neon y Clerk; las pruebas usan PGlite y claves RSA generadas en la
   prueba. Así se prueba de punta a punta (cliente HTTP → Hono → JWT → Drizzle →
   PostgreSQL) sin red ni cuentas, con la **misma suite de contrato** que los modos
   local y Supabase.
8. **Desarrollo local**: `npm run dev:api` (Hono en Node, puerto 8787, lee
   `.env.local`); Vite reenvía `/api` a ese puerto.

## Consecuencias

- (+) Los tres proveedores pasan el mismo contrato; la UI no cambia.
- (+) Las credenciales de la base solo existen en el servidor.
- (−) clerk-js pesa (unos 590 kB comprimidos). Se descarga solo en modo Neon y en
  diferido, y Vite muestra un aviso de tamaño en el build.
- (+) Verificado con cuentas reales en local (`npm run dev:api`): Clerk, migración
  en Neon, subir datos, renovar y aislamiento por usuario.
- (−) **En Vercel la función `api/v1.ts` no carga** (`FUNCTION_INVOCATION_FAILED`,
  2026-12-04). Causa probable: Vercel compila cada archivo por separado y los
  imports relativos sin extensión fallan en ESM. Como la app usa Supabase, `api/`
  se excluyó del despliegue (`.vercelignore`). Para usar Neon en Vercel, primero hay
  que empaquetar la función (p. ej. con esbuild en un solo archivo) y revisar el log
  de la función en Vercel.
