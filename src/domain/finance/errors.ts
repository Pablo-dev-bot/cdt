/** Códigos de error de reglas de negocio; la UI los traduce con i18n. */
export type DomainErrorCode = 'renovacion_estado_invalido' | 'aporte_negativo'

/** Violación de una regla de negocio (no un error de programación). */
export class DomainError extends Error {
  readonly code: DomainErrorCode

  constructor(code: DomainErrorCode, message: string) {
    super(message)
    this.name = 'DomainError'
    this.code = code
  }
}
