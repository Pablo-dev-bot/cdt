import type { ComponentType } from 'react'
import type { IsoDate, Posicion } from '@/domain/finance'
import type { InvestmentType } from '@/domain/investments'
import type { LoadStatus } from '@/shared/lib/async'

/** Props del formulario de un tipo de inversión. */
export interface InvestmentFormProps<TBorrador> {
  defaultValues?: Partial<TBorrador>
  onSubmit: (borrador: TBorrador) => void | Promise<void>
  onCancel?: () => void
}

/** Props de la vista de detalle de un tipo de inversión. */
export interface InvestmentDetailProps<TPosicion> {
  posicion: TPosicion
}

/**
 * Parte visual del contrato de inversión. Extiende el `InvestmentType` puro
 * del dominio con los componentes de formulario y detalle, que viven en la
 * feature (p. ej. features/cdt). Ver docs/adr/0002-contrato-de-inversion.md.
 */
export interface InvestmentModule<TPosicion, TBorrador> {
  type: InvestmentType<TPosicion, TBorrador>
  /** Nombre visible (desde i18n). */
  label: string
  FormComponent: ComponentType<InvestmentFormProps<TBorrador>>
  DetailComponent: ComponentType<InvestmentDetailProps<TPosicion>>
}

/** Estado de carga de una fuente. Debe ser la MISMA referencia mientras no cambie. */
export interface PortfolioSourceState {
  status: LoadStatus
  error: unknown
}

/**
 * Fuente de posiciones para el portafolio (ADR 0004). Cada tipo de inversión
 * registra una en su AppModule; el dashboard combina todas sin conocerlas.
 * Su forma (subscribe + getState) encaja con useSyncExternalStore.
 */
export interface PortfolioSource {
  /** Id del tipo de inversión, p. ej. 'cdt'. */
  id: string
  label: string
  /** Carga si aún no se cargó. */
  load: () => Promise<void>
  /** Fuerza la recarga (botón Reintentar). */
  reload: () => Promise<void>
  subscribe: (listener: () => void) => () => void
  getState: () => PortfolioSourceState
  /** Posiciones comunes calculadas a la fecha (vía `InvestmentType.resumir`). */
  getPosiciones: (hoy: IsoDate) => Posicion[]
  /** Ruta del detalle de una posición, p. ej. '/cdts/abc'. */
  detailPath: (id: string) => string
}
