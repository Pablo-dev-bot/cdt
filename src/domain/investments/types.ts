import type { InterestBreakdown, IsoDate, Posicion } from '../finance'

/** Un problema de validación. `codigo` se traduce en la UI con i18n. */
export interface ValidationIssue<TCampo extends string = string, TCodigo extends string = string> {
  campo: TCampo
  codigo: TCodigo
}

export type ValidationResult<TValor, TIssue extends ValidationIssue = ValidationIssue> =
  { ok: true; valor: TValor } | { ok: false; errores: TIssue[] }

/**
 * Contrato común de un tipo de inversión (parte pura, sin React).
 *
 * El CDT es la primera implementación. Agregar fondos, cuentas de alto
 * rendimiento, ahorro en dólares, etc. = implementar esta interfaz en
 * `src/domain/investments/<tipo>.ts` y registrar su módulo de UI
 * (`InvestmentModule` en "@/shared/investments"). El dashboard trabaja con
 * `Posicion`, así que no cambia. Ver docs/adr/0002-contrato-de-inversion.md.
 *
 * @typeParam TPosicion Entidad guardada (p. ej. `Cdt`).
 * @typeParam TBorrador Datos que ingresa el usuario (p. ej. `CdtDraft`).
 */
export interface InvestmentType<TPosicion, TBorrador> {
  /** Identificador estable, p. ej. 'cdt'. Se guarda en la base de datos. */
  readonly id: string
  /** Nombre corto por defecto; la UI puede sobrescribirlo desde i18n. */
  readonly nombre: string
  /** Intereses de toda la vida de la inversión (bruto, retención, neto). */
  calcularRendimiento(posicion: TPosicion): InterestBreakdown
  /** Intereses ganados desde el inicio hasta `fecha`. */
  calcularDevengado(posicion: TPosicion, fecha: IsoDate): InterestBreakdown
  /** Reglas de negocio sobre los datos del usuario (no de formato). */
  validar(borrador: TBorrador): ValidationResult<TBorrador>
  /** Vista común para portafolio, dashboard y alertas. */
  resumir(posicion: TPosicion, hoy: IsoDate): Posicion
}
