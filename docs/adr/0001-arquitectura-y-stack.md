# 0001. Arquitectura por capas, features autocontenidas y stack base

- Estado: Aceptado
- Fecha: 2026-12-04

## Contexto

La app registra CDT hoy, pero debe crecer a fondos, cuentas de alto rendimiento,
ahorro en dólares, acciones/ETF, metas múltiples, notificaciones y reportes PDF
sin reescribir lo existente. Además los cálculos financieros deben ser exactos y
verificables, y la persistencia debe poder cambiar entre localStorage, Supabase
y Neon.

## Decisión

1. **Stack:** React 19 + TypeScript strict + Vite 8 (con React Compiler),
   Tailwind CSS v4, Remix Icon, React Router, Zustand, React Hook Form + Zod,
   Recharts, date-fns, Vitest + Testing Library, ESLint + Prettier, alias `@/`.
2. **Capas** (`src/`):
   - `domain/`: funciones puras (fórmulas, contrato de inversión). Sin React,
     estado, UI ni infraestructura.
   - `features/`: un módulo autocontenido por funcionalidad. Su API pública es
     `index.ts`; nadie importa archivos internos de otra feature.
   - `shared/`: UI genérica, utilidades, esquemas Zod, config, i18n.
   - `infrastructure/storage/`: repositorios por proveedor detrás de una fábrica.
     La UI solo conoce las interfaces.
   - `app/`: arranque, router, layout y registro de módulos.
3. **Registro de módulos:** cada feature exporta un `AppModule` (rutas, ítems de
   menú, widgets del dashboard, `enabled`) y `src/app/modules.ts` los combina.
   El dashboard lee los widgets por contexto (`useDashboardWidgets`), sin
   importar `app/`, así que agregar un módulo no toca el dashboard.
4. **Límites verificados por el linter** (`no-restricted-imports`):
   importar `@/features/x/...` interno, un proveedor concreto de storage desde la
   UI, o React/infra desde `domain/` falla en `npm run lint`. Los comentarios
   `eslint-disable` están deshabilitados (`noInlineConfig`).
5. **TypeScript estricto** con `noUncheckedIndexedAccess` y
   `noPropertyAccessFromIndexSignature`; `any` prohibido.
6. **Variables de entorno** validadas con Zod al arrancar (`shared/config/env.ts`);
   feature flags `VITE_FF_*` en `shared/config/featureFlags.ts`.
7. **Textos** centralizados en `shared/i18n/es-CO.ts` con tipo `Messages` para
   futuras traducciones.

## Consecuencias

- (+) Cada tipo de inversión nuevo es una feature + su registro; el resto no cambia.
- (+) Las fórmulas se prueban sin navegador ni base de datos.
- (+) Las reglas de capas no dependen de la memoria del equipo: las impone el lint.
- (−) Algo más de ceremonia (index.ts, registro) que una app plana.
- (−) El lint con información de tipos es más lento que el básico.
- Pendiente: el contrato `InvestmentType` necesita componentes de formulario y
  detalle, pero `domain/` no puede importar React. Se resolverá en la fase 2
  (ADR 0002) separando la parte pura (dominio) de la parte visual (feature).
