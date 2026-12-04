# 0003. Repositorios intercambiables, documento local único y stores por feature

- Estado: Aceptado
- Fecha: 2026-12-04

## Contexto

La app debe funcionar sin cuenta (localStorage) y más adelante con Supabase o
Neon, sin que la UI note la diferencia. También debe tolerar datos corruptos,
navegadores sin espacio o con localStorage bloqueado, y ofrecer respaldo JSON.

## Decisión

1. **Interfaces asíncronas** en `infrastructure/storage/repositories.ts`:
   `BankRepository`, `CdtRepository`, `SettingsRepository` y `DataRepository`,
   agrupadas en `AppStorage`. Son asíncronas aunque localStorage no lo sea, para que
   los proveedores remotos encajen sin cambios.
2. **Fábrica única** (`getStorage()`) según `VITE_DB_PROVIDER`. Supabase y Neon
   lanzan `not_configured` hasta las fases 7 y 8. El lint impide importar un
   proveedor concreto fuera de `infrastructure/`.
3. **Suite de contrato** (`__tests__/storageContract.ts`): las mismas pruebas
   que pasa el proveedor local deben pasarlas Supabase y Neon.
4. **Proveedor local:** un solo documento JSON versionado
   (`invens-cdt:data` → `{ version: 1, banks, cdts, settings }`), validado con Zod
   en cada lectura. Cada operación lee, modifica y escribe el documento completo
   (dos pestañas no se pisan con datos viejos en memoria), y la renovación es
   atómica. Si localStorage está bloqueado se usa memoria.
5. **Errores tipados** (`StorageError` con `code`): `not_found`, `conflict`,
   `invalid_data`, `corrupt`, `quota`, `unavailable` (reintentable),
   `unauthorized`, `not_configured`. Los datos corruptos **no se borran**: se
   reportan para que el usuario importe un respaldo o los borre a conciencia.
6. **Validación en dos niveles:** Zod (`shared/schemas`) para la forma de los
   datos externos y `validarCdt` del dominio para las reglas de negocio. El
   repositorio aplica ambas; la API de Neon hará lo mismo en el servidor.
7. **Stores Zustand por feature** (`cdt`, `banks`, `settings`), creados con una
   fábrica que recibe el repositorio de forma perezosa (se pueden probar y un error
   de configuración aparece como estado de error con reintento). La carga se
   deduplica. Las mutaciones lanzan `StorageError` para que el formulario muestre
   el motivo. Los hooks (`useCdts`, `useBanks`, `useSettings`) disparan la carga
   en el primer uso.
8. **Acciones de datos** (`dataActions`: exportar, importar, datos de ejemplo,
   borrar todo) viven en `settings` y recargan todos los stores. La
   sincronización entre pestañas escucha el evento `storage`.
9. **Datos de ejemplo:** 3 bancos ficticios ("Banco Ejemplo A/B/C") con tasas de
   demostración y 4 CDT con fechas relativas a hoy. Los ids llevan el prefijo
   `ejemplo-`. Se cargan solo a pedido y con `merge`, que no borra los datos
   del usuario.

## Consecuencias

- (+) Cambiar de proveedor no toca la UI ni los stores.
- (+) Los fallos del navegador (cuota, bloqueo, corrupción) llegan a la UI como
  estados con mensaje y, si aplica, reintento.
- (−) Reescribir el documento completo es O(n) por operación; aceptable para
  cientos de CDT. Si crece mucho, se migra a IndexedDB detrás de la misma interfaz.
- Pendiente para Supabase/Neon: convertir las tasas (fracción ↔ porcentaje
  `numeric(7,4)`) y los nombres de columna (`snake_case`) en el repositorio.
