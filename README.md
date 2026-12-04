# Mis CDT

App web (mobile-first) para registrar y analizar inversiones en CDT en bancos
colombianos: tasas E.A., retención en la fuente, intereses devengados,
proyecciones y alertas (Fogafín, vencimientos, tasa real negativa).

> Herramienta informativa; no constituye asesoría financiera.

**Estado:** las 9 fases están completas. Hay tres modos de persistencia: navegador
(sin cuenta), Supabase, y Neon con API propia.

## Requisitos

- Node.js 22 o superior (probado con Node 26)
- npm 10 o superior

## Instalación

```bash
npm install
cp .env.example .env.local   # opcional: por defecto usa localStorage
npm run dev                  # http://localhost:5173
```

## Scripts

| Script                  | Qué hace                                              |
| ----------------------- | ----------------------------------------------------- |
| `npm run dev`           | Servidor de desarrollo con recarga en caliente        |
| `npm run build`         | Typecheck + build de producción en `dist/`            |
| `npm run preview`       | Sirve el build de producción                          |
| `npm run typecheck`     | TypeScript estricto (`tsc -b`)                        |
| `npm run lint`          | ESLint con tipos + reglas de arquitectura, 0 avisos   |
| `npm run format`        | Prettier (ordena también clases de Tailwind)          |
| `npm test`              | Vitest una vez                                        |
| `npm run test:watch`    | Vitest en modo observación                            |
| `npm run test:coverage` | Cobertura de `src/domain`                             |
| `npm run check`         | typecheck + lint + formato + tests (usar antes de PR) |
| `npm run dev:api`       | API v1 local (Hono, puerto 8787) para el modo Neon    |
| `npm run db:generate`   | Genera una migración Drizzle desde `api/_db/schema`   |
| `npm run db:migrate`    | Aplica las migraciones en `DATABASE_URL` (Neon)       |
| `npm run test:supabase` | Contrato contra un proyecto Supabase real (opcional)  |

## Arquitectura

```
├── api/                     # Solo Neon: API REST v1 (Hono) en Vercel
│   ├── v1.ts                #   función de Vercel (/api/v1/*)
│   ├── _app.ts              #   rutas, auth y errores (inyectable, probada sin red)
│   ├── _routes/ _middleware/
│   ├── _db/                 #   schema.ts (Drizzle), repository.ts, migrations/
│   └── _tests/              #   punta a punta: HTTP → Hono → JWT → Drizzle → PGlite
├── supabase/                # Solo Supabase: migrations/ (SQL + RLS) y tests/ (PGlite)
├── docs/adr/                # Decisiones de arquitectura (0001–0008)
└── src/
    ├── app/                 # Arranque, router, layout, registro de módulos
    ├── domain/
    │   ├── finance/         # Fórmulas puras + __tests__/
    │   └── investments/     # Contrato común de inversión
    ├── features/            # cdt, banks, dashboard, simulator, settings, auth
    │   └── <feature>/       # components/, hooks/, store/, types.ts, index.ts
    ├── shared/              # ui/, charts/, lib/, hooks/, config/, i18n/, modules/,
    │                        # schemas/, investments/
    ├── infrastructure/
    │   ├── storage/         # Fábrica + local/, supabase/, neon/, sql/ (filas compartidas)
    │   ├── auth/            # Supabase Auth y Clerk detrás de AuthService
    │   └── supabase/        # Cliente y tipos de la base
    └── test/                # Setup, accesibilidad (axe) y contraste
```

Las carpetas internas de `api/` empiezan con `_` para que Vercel no las convierta
en funciones. Por la misma razón, el código que la API comparte con el frontend
(dominio, esquemas, filas SQL) usa rutas relativas en vez del alias `@/`.

Reglas (impuestas por `npm run lint`, ver [ADR 0001](docs/adr/0001-arquitectura-y-stack.md)):

- `domain/` no importa React, estado, UI ni infraestructura.
- Una feature solo se importa desde su `index.ts` (`@/features/cdt`).
- La UI solo usa `@/infrastructure/storage`, nunca un proveedor concreto.
- Prohibido `any` y prohibido desactivar reglas con comentarios.
- Los componentes no calculan: llaman funciones de `src/domain`.
- Todo texto visible vive en `src/shared/i18n/es-CO.ts`.

### Registro de módulos

Además de rutas, menú y widgets, un tipo de inversión registra `portfolioSources`:
el dashboard combina todas las fuentes y calcula KPIs, gráficas y alertas sin
conocer el tipo ([ADR 0004](docs/adr/0004-dashboard-y-graficas.md)).

Cada feature exporta un `AppModule` desde su `index.ts`:

```ts
export const banksModule: AppModule = {
  id: 'banks',
  enabled: true, // o un feature flag
  routes: [{ path: 'bancos', lazy: ... }],
  navItems: [{ id: 'banks', to: '/bancos', label: t.nav.banks, icon: RiBankLine, order: 30, mobile: true }],
  widgets: [], // widgets del dashboard
}
```

y se agrega a `src/app/modules.ts`. Rutas, menú y dashboard se derivan solos.

### Feature flags

Variables `VITE_FF_*` (ver `.env.example`), validadas en
`src/shared/config/env.ts` y expuestas como `featureFlags` desde `@/shared/config`:

| Flag                  | Efecto                                                       |
| --------------------- | ------------------------------------------------------------ |
| `VITE_FF_SIMULATOR`   | Muestra el simulador (activo por defecto)                    |
| `VITE_FF_AUTH`        | Fuerza la pantalla de ingreso (siempre activa en la nube)    |
| `VITE_FF_DEBUG_PANEL` | Panel de depuración: proveedor, sesión y estado de los datos |

Un módulo nuevo en desarrollo se registra con `enabled: featureFlags.<flag>`.

## Pantallas

| Ruta                | Qué hace                                                                                             |
| ------------------- | ---------------------------------------------------------------------------------------------------- |
| `/cdts`             | Lista con filtros (banco, estado) y orden en la URL; menú de acciones                                |
| `/cdts/nuevo`       | Formulario con vista previa en vivo (vencimiento, bruto, retención, neto, NMV)                       |
| `/cdts/:id`         | Detalle: progreso, devengado a hoy, al vencimiento, pagos e historial                                |
| `/cdts/:id/editar`  | Edición (el monto se bloquea si el CDT ya se renovó)                                                 |
| `/cdts/:id/renovar` | Renovación con capital + intereses netos + aporte opcional                                           |
| `/bancos`           | Catálogo editable; avisa si la tasa lleva más de 30 días sin actualizar                              |
| `/ajustes`          | Inflación, aporte, meta, tema, respaldo JSON y datos de ejemplo                                      |
| `/`                 | Dashboard: alertas, KPIs, capital por banco, tasas, vencimientos y proyección                        |
| `/simulador`        | Compara el mismo CDT en cada banco (con enlace a registrarlo) y simula un plan de ahorro con tu meta |

## Fórmulas financieras

Todas viven en `src/domain/finance` como funciones puras con JSDoc (fórmula y
ejemplo) y pruebas en `__tests__/`. Las tasas son fracciones (0,1 = 10 %) y el
dinero son pesos enteros. Detalles y decisiones en
[ADR 0002](docs/adr/0002-contrato-de-inversion-y-reglas-de-calculo.md).

| Concepto                | Fórmula                                                     | Función                 |
| ----------------------- | ----------------------------------------------------------- | ----------------------- |
| Tasa periódica          | i_p = (1 + EA)^(días / base) − 1                            | `tasaPeriodica`         |
| E.A. → NMV              | NMV = 12 × ((1 + EA)^(1/12) − 1)                            | `eaANominalMensual`     |
| NMV → E.A.              | EA = (1 + NMV/12)^12 − 1                                    | `nominalMensualAEa`     |
| Intereses brutos        | capital × i_p, por cada periodo de pago                     | `cronogramaPagos`       |
| Retención (4 %)         | retención = round(bruto × 4 %) · neto = bruto − retención   | `aplicarRetencion`      |
| Devengado a hoy         | pagos causados + capital × i_p(días del periodo en curso)   | `calcularDevengadoCdt`  |
| Tasa real               | (1 + EA) / (1 + inflación) − 1                              | `tasaReal`              |
| Tasa promedio ponderada | Σ(monto × tasa) / Σ montos (solo activos)                   | `tasaPromedioPonderada` |
| Proyección              | saldo += round(saldo × i_m) − retención + aporte, mes a mes | `proyectarAhorro`       |
| Renovación              | capital nuevo = capital + intereses netos + aporte          | `renovarCdt`            |

**Caso de prueba:** $1.000.000 al 10 % E.A., 180 días, base 360, al vencimiento →
bruto **$48.809** · retención **$1.952** · neto **$46.857**.

Con pago mensual el mismo CDT paga 6 × $7.974 = $47.844 brutos: el capital no se
capitaliza dentro del CDT, por eso rinde menos que al vencimiento.

Alertas (`generarAlertas`): vence en ≤ 7 días · más de $50.000.000 en un banco
(Fogafín) · tasa sin actualizar > 30 días · tasa real promedio negativa.

## Persistencia

`VITE_DB_PROVIDER` elige el proveedor (`local` por defecto). Stores y UI solo
usan `getStorage()` y las interfaces de `@/infrastructure/storage`
([ADR 0003](docs/adr/0003-repositorios-y-estado.md)).

| Proveedor  | Estado | Dónde guarda                                                 |
| ---------- | ------ | ------------------------------------------------------------ |
| `local`    | Listo  | localStorage, clave `invens-cdt:data` (documento versionado) |
| `supabase` | Listo  | PostgreSQL + Auth + RLS (ver abajo)                          |
| `neon`     | Listo  | PostgreSQL de Neon vía API `/api/v1` (Vercel) + Clerk        |

- **Respaldo:** exportar/importar JSON (`{ app, version, exportadoEn, banks, cdts, settings }`),
  validado con Zod, incluida la integridad referencial.
- **Datos de ejemplo:** 3 bancos ficticios y 4 CDT (ids `ejemplo-*`), cargados a
  pedido sin borrar tus datos.
- **Nuevo proveedor:** implementa `AppStorage` y haz que pase
  `describeStorageContract` (`src/infrastructure/storage/__tests__`).

### Configuración de Supabase

1. **Crea el proyecto** en [supabase.com](https://supabase.com) (plan gratuito: 500 MB,
   2 proyectos, se pausa tras 1 semana sin uso y no tiene respaldos automáticos;
   exporta respaldos JSON desde Ajustes).
2. **Aplica la migración** `supabase/migrations/20261204120000_esquema_inicial.sql`:
   - Opción simple: Supabase → _SQL Editor_ → pega el archivo → _Run_.
   - Con CLI: `npx supabase link --project-ref <ref>` y luego `npx supabase db push`
     (te pedirá la contraseña de la base; escríbela tú en la terminal).
3. **Auth** → _URL Configuration_: agrega `http://localhost:5173` (y tu dominio de
   producción) a _Site URL_ / _Redirect URLs_, para que el enlace de confirmación de
   correo vuelva a la app.
4. **Variables** en `.env.local` (no se suben a git):
   ```bash
   VITE_DB_PROVIDER=supabase
   VITE_SUPABASE_URL=https://<ref>.supabase.co
   VITE_SUPABASE_ANON_KEY=<anon / publishable key>
   ```
   Solo la anon key: es pública y la protege RLS. **Nunca** la service_role key ni la
   contraseña de la base en el frontend.
5. Reinicia `npm run dev`, crea tu cuenta en `/ingresar` y, si tenías datos en
   modo local, súbelos desde **Ajustes → Datos de este navegador**.

**Seguridad:** RLS en todas las tablas (`user_id = auth.uid()`), sin permisos para
`anon`, funciones `SECURITY INVOKER` y restricciones en la base (rangos, vencimiento
= apertura + plazo, no borrar bancos con CDT).

**Pruebas:**

- `npm test` incluye la migración en PostgreSQL embebido (PGlite): RLS, restricciones
  y operaciones atómicas, sin red.
- `npm run test:supabase` corre la suite de contrato contra tu proyecto real. Requiere
  `SUPABASE_TEST_URL`, `SUPABASE_TEST_ANON_KEY`, `SUPABASE_TEST_EMAIL` y
  `SUPABASE_TEST_PASSWORD` en la terminal, con una cuenta **exclusiva de pruebas**
  (la suite borra sus datos).

### Configuración de Neon + Clerk (API en Vercel)

Arquitectura: navegador → `/api/v1` (Hono en una función de Vercel) → Neon
(Drizzle + `@neondatabase/serverless`). Cuentas con **Clerk**: la API valida el
token de sesión (JWKS) y filtra todo por el usuario del token
([ADR 0007](docs/adr/0007-neon-api-clerk.md)).

1. **Neon**: crea un proyecto en [neon.tech](https://neon.tech) (plan gratuito: hasta
   100 proyectos, 1 GB c/u; la base se suspende tras ~5 min sin uso y despierta
   sola; permite ramas dev/prod). Copia la cadena _Pooled connection_.
2. **Clerk**: crea una aplicación en [clerk.com](https://clerk.com) con _Email +
   Password_. Copia la _Publishable key_ y la _Frontend API URL_ (emisor).
3. **Variables** en `.env.local` (ver `.env.example`):
   ```bash
   VITE_DB_PROVIDER=neon
   VITE_CLERK_PUBLISHABLE_KEY=pk_test_...
   # Solo servidor (sin VITE_):
   DATABASE_URL=postgresql://...neon.tech/neondb?sslmode=require
   CLERK_ISSUER=https://tu-app.clerk.accounts.dev
   CLERK_AUTHORIZED_PARTIES=http://localhost:5173
   ```
4. **Migración**: `npm run db:migrate` (aplica `api/_db/migrations` con DATABASE_URL).
   Para cambiar el esquema: edita `api/_db/schema.ts` y `npm run db:generate`.
5. **Desarrollo**: en dos terminales, `npm run dev:api` (API en :8787, registra cada
   petición con su tiempo) y `npm run dev` (Vite reenvía `/api`). En el plan gratuito
   Neon suspende la base tras ~5 min sin uso: la primera petición después tarda unos
   segundos (medido: ~7–8 s); las siguientes, ~0,2–0,9 s.
6. **Vercel**: importa el repositorio (raíz `cdt`), agrega las mismas variables en
   _Settings → Environment Variables_ (las de servidor sin `VITE_`) y despliega.
   `vercel.json` ya define el build, la API y el fallback del SPA. Agrega el dominio de
   Vercel a `CLERK_AUTHORIZED_PARTIES` y a los orígenes permitidos de Clerk.

**API v1**: `GET/POST /banks`, `GET/PUT/DELETE /banks/:id`, `GET/POST /cdts`
(`?bankId=&estado=`), `GET/PUT/DELETE /cdts/:id`, `POST /cdts/:id/renovar`,
`GET/PUT /settings`, `GET /data/export`, `POST /data/import`, `POST /data/merge`,
`DELETE /data`, `GET /health`. Errores: `{ error: { code, message, details } }`.

**Pruebas** (`npm test`): la API se prueba de punta a punta sin red con PGlite y
tokens firmados en la prueba. Corre la misma suite de contrato que local y
Supabase, más autenticación, aislamiento entre usuarios y validación.

## Despliegue gratuito

La app es un SPA estático (`dist/`). La forma de desplegarla depende del modo:

| Modo       | Dónde                                                                   | Qué configurar                                                                                          |
| ---------- | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `local`    | Vercel, Netlify, Cloudflare Pages…                                      | Nada: los datos quedan en el navegador de cada persona                                                  |
| `supabase` | Vercel (u otro hosting estático)                                        | `VITE_DB_PROVIDER`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`; agrega el dominio a las URLs de Auth |
| `neon`     | **Vercel** (la API vive en sus funciones; ⚠ hoy excluida, ver ADR 0007) | Las 5 variables de Neon/Clerk (ver arriba); `npm run db:migrate` contra la base de producción           |

**Vercel, paso a paso:**

1. Sube el repositorio a GitHub e impórtalo en [vercel.com](https://vercel.com/new).
   Directorio raíz: `cdt`.
2. Vercel detecta Vite. `vercel.json` ya define el build (`npm run build`), la salida
   (`dist`), la API `/api/v1`, el fallback del SPA (para que `/cdts/abc` funcione al
   recargar), las cabeceras de seguridad y el caché largo de `/assets`.
3. En _Settings → Environment Variables_ agrega las variables del modo elegido. Las
   `VITE_*` se incluyen en el bundle; las de servidor (`DATABASE_URL`,
   `CLERK_ISSUER`…) solo las ve la API.
4. Despliega. Cada rama obtiene una URL de vista previa. Con Neon puedes usar una
   rama de base de datos para _preview_ y otra para _production_.

> Plan gratuito: Supabase pausa el proyecto tras 1 semana sin uso y Neon suspende
> la base tras ~5 min (despierta sola). Ninguno hace respaldos automáticos en el
> plan gratuito: exporta respaldos JSON desde **Ajustes**.

## Cómo agregar un nuevo tipo de inversión

El dashboard, las alertas y el portafolio trabajan con una `Posicion` común. Por
eso un tipo nuevo se **agrega y registra**, sin tocar lo existente
([ADR 0002](docs/adr/0002-contrato-de-inversion-y-reglas-de-calculo.md),
[ADR 0004](docs/adr/0004-dashboard-y-graficas.md)). Ejemplo: una **cuenta de alto
rendimiento** (saldo que rinde a una tasa E.A., sin vencimiento).

**1. Dominio puro** — `src/domain/investments/cuenta.ts` (sin React):

```ts
import { aplicarRetencion, diffDays, tasaPeriodica, type Posicion } from '../finance'
import type { InvestmentType } from './types'

export interface Cuenta {
  id: string
  bankId: string
  saldo: number // pesos enteros
  tasaEA: number // fracción
  fechaApertura: string
  activa: boolean
}
export type CuentaDraft = Omit<Cuenta, 'id'>

export const cuentaInvestmentType: InvestmentType<Cuenta, CuentaDraft> = {
  id: 'cuenta',
  nombre: 'Cuenta de alto rendimiento',
  // Sin vencimiento: el "rendimiento" se proyecta a 1 año.
  calcularRendimiento: (c) => aplicarRetencion(c.saldo * tasaPeriodica(c.tasaEA, 365, 365)),
  calcularDevengado: (c, fecha) =>
    aplicarRetencion(
      c.saldo * tasaPeriodica(c.tasaEA, Math.max(diffDays(c.fechaApertura, fecha), 0), 365),
    ),
  validar: (d) =>
    d.saldo > 0 && d.tasaEA > 0
      ? { ok: true, valor: d }
      : { ok: false, errores: [{ campo: 'saldo', codigo: 'monto_invalido' }] },
  resumir: (c, hoy): Posicion => ({
    id: c.id,
    tipo: 'cuenta',
    institucionId: c.bankId,
    capital: c.saldo,
    tasaEA: c.tasaEA,
    fechaInicio: c.fechaApertura,
    fechaVencimiento: null, // sin vencimiento: no aparece en "vencimientos"
    activo: c.activa,
    rendimiento: cuentaInvestmentType.calcularRendimiento(c),
    devengado: cuentaInvestmentType.calcularDevengado(c, hoy),
  }),
}
```

Agrega sus pruebas en `src/domain/investments/__tests__/cuenta.test.ts`, con
fórmulas y casos borde.

**2. Datos** — nunca a mano; siempre con una migración nueva:

- Supabase: `supabase/migrations/<fecha>_cuentas.sql` con la tabla `cuentas`
  (`user_id`, RLS con `user_id = (select auth.uid())`) y sus pruebas en
  `supabase/tests`.
- Neon: agrega la tabla en `api/_db/schema.ts`, `npm run db:generate` y las rutas
  `/api/v1/cuentas` en `api/_app.ts` (las rutas v1 existentes no cambian).
- Un repositorio `CuentaRepository` en `infrastructure/storage` para cada proveedor.

**3. Feature** — `src/features/cuenta/` con `store/` (Zustand, como `cdtStore`),
`components/` (formulario y detalle, con textos en `shared/i18n`) y:

```ts
// src/features/cuenta/portfolioSource.ts
export const cuentaPortfolioSource: PortfolioSource = {
  id: 'cuenta',
  label: t.nav.cuentas,
  load: () => cuentaStore.getState().load(),
  reload: () => cuentaStore.getState().load({ force: true }),
  subscribe: (l) => cuentaStore.subscribe(l),
  getState: () => cuentaStore.getState(),
  getPosiciones: (hoy) =>
    cuentaStore.getState().items.map((c) => cuentaInvestmentType.resumir(c, hoy)),
  detailPath: (id) => `/cuentas/${id}`,
}

// src/features/cuenta/index.ts
export const cuentaModule: AppModule = {
  id: 'cuenta',
  enabled: featureFlags.cuentas, // nace detrás de un flag (VITE_FF_CUENTAS)
  routes: [
    {
      path: 'cuentas',
      lazy: async () => ({ Component: (await import('./components/CuentasPage')).CuentasPage }),
    },
  ],
  navItems: [
    {
      id: 'cuentas',
      to: '/cuentas',
      label: t.nav.cuentas,
      icon: RiWallet3Line,
      order: 25,
      mobile: false,
    },
  ],
  widgets: [], // opcional: widgets propios que usen usePortfolio()
  portfolioSources: [cuentaPortfolioSource],
}
```

**4. Registro** — agrega `cuentaModule` a `src/app/modules.ts`.

Con eso, el capital, el devengado, la tasa ponderada, la distribución por banco, el
límite de Fogafín (que suma todo lo que tengas en un banco), la proyección y el
simulador incluyen la cuenta, sin cambiar ni una línea del dashboard.

**5. Verifica** — `npm run check`: los límites entre capas los impone el lint, y
la prueba de accesibilidad (`src/test/a11y.test.tsx`) admite las rutas nuevas.

## Calidad, accesibilidad y seguridad

- **Pruebas** (`npm test`, unas 300):
  - dominio con 99 % de cobertura, incluido el caso oficial;
  - formularios, KPIs, lista, simulador y autenticación;
  - contrato de almacenamiento para los tres proveedores;
  - migraciones SQL en PostgreSQL embebido (PGlite);
  - la API de punta a punta.
- **Accesibilidad AA**:
  - axe-core audita todas las pantallas, el menú y los diálogos;
  - una prueba verifica el contraste de cada token de color en ambos temas (texto
    4,5:1; bordes de controles 3:1);
  - todo se maneja con teclado (menús, diálogos con foco atrapado, pestañas), con
    enlace "Saltar al contenido" y área táctil de 44 px;
  - los estados de color siempre llevan ícono y texto, cada gráfica tiene su tabla,
    y se respeta "reducir movimiento".
- **Seguridad**:
  - Supabase con RLS; la API de Neon valida el JWT de Clerk y filtra por el usuario
    del token;
  - los secretos (`DATABASE_URL`, contraseñas, `service_role`) nunca llevan prefijo
    `VITE_`;
  - cabeceras de seguridad en `vercel.json`;
  - tras ingresar solo se redirige a rutas internas.
- **Decisiones** documentadas en [`docs/adr`](docs/adr/README.md).
