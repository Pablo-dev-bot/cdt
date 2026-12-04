import { DIAS_POR_PERIODO } from './constants'
import { addDaysIso, diffDays } from './dates'
import { DomainError } from './errors'
import { interesesPorDias, sumarIntereses, tasaPeriodica } from './rates'
import type {
  BaseDias,
  Cdt,
  CdtDraft,
  InterestBreakdown,
  IsoDate,
  Periodicidad,
  Pesos,
  Rate,
} from './types'

/** Campos mínimos para calcular rendimientos de un CDT. */
export type CdtTerms = Pick<
  Cdt,
  'montoInvertido' | 'tasaEA' | 'plazoDias' | 'fechaApertura' | 'periodicidadPago' | 'baseDias'
>

/** Un pago de intereses dentro del cronograma del CDT. */
export interface PagoIntereses extends InterestBreakdown {
  numero: number
  fechaInicio: IsoDate
  fechaPago: IsoDate
  dias: number
}

/**
 * Fecha de vencimiento: apertura + plazo en días calendario.
 * (Si cae en día no hábil el banco suele pagar el siguiente hábil; eso no
 * cambia los intereses pactados y no se modela.)
 *
 * Fórmula: vencimiento = apertura + plazoDias
 * @example calcularVencimiento('2026-01-01', 180) // '2026-06-30'
 */
export function calcularVencimiento(fechaApertura: IsoDate, plazoDias: number): IsoDate {
  return addDaysIso(fechaApertura, plazoDias)
}

/**
 * Días de cada periodo de pago; `al_vencimiento` usa el plazo completo.
 * @example diasPorPeriodo('trimestral', 360) // 90
 */
export function diasPorPeriodo(periodicidad: Periodicidad, plazoDias: number): number {
  return periodicidad === 'al_vencimiento' ? plazoDias : DIAS_POR_PERIODO[periodicidad]
}

/**
 * Cronograma de pagos de intereses. El capital es constante (los intereses
 * pagados no se capitalizan dentro del CDT). Si el plazo no es múltiplo del
 * periodo, el último pago cubre los días restantes.
 *
 * Fórmula por pago k: bruto_k = capital × ((1 + EA)^(días_k / base) − 1),
 * con retención del 4 % aplicada en cada pago.
 * @example
 * cronogramaPagos({ montoInvertido: 1_000_000, tasaEA: 0.10, plazoDias: 180,
 *   fechaApertura: '2026-01-01', periodicidadPago: 'mensual', baseDias: 360 })
 * // 6 pagos de { bruto: 7974, retencion: 319, neto: 7655 }
 */
export function cronogramaPagos(terms: CdtTerms): PagoIntereses[] {
  const { montoInvertido, tasaEA, plazoDias, fechaApertura, periodicidadPago, baseDias } = terms
  if (!Number.isInteger(plazoDias) || plazoDias <= 0) {
    throw new RangeError(`Plazo inválido: ${plazoDias}`)
  }

  const periodo = Math.min(diasPorPeriodo(periodicidadPago, plazoDias), plazoDias)
  const pagos: PagoIntereses[] = []
  let transcurridos = 0

  while (transcurridos < plazoDias) {
    const dias = Math.min(periodo, plazoDias - transcurridos)
    pagos.push({
      numero: pagos.length + 1,
      fechaInicio: addDaysIso(fechaApertura, transcurridos),
      fechaPago: addDaysIso(fechaApertura, transcurridos + dias),
      dias,
      ...interesesPorDias(montoInvertido, tasaEA, dias, baseDias),
    })
    transcurridos += dias
  }
  return pagos
}

/**
 * Intereses totales del CDT al vencimiento (suma del cronograma).
 *
 * Caso de prueba: $1.000.000 al 10 % E.A., 180 días, base 360, al vencimiento
 * @example calcularRendimientoCdt(caso) // { bruto: 48809, retencion: 1952, neto: 46857 }
 */
export function calcularRendimientoCdt(terms: CdtTerms): InterestBreakdown {
  return sumarIntereses(cronogramaPagos(terms))
}

/** Resultado del devengado a una fecha. */
export interface Devengado extends InterestBreakdown {
  diasTranscurridos: number
  diasTotales: number
  /** Avance hacia el vencimiento, entre 0 y 1. */
  progreso: number
  /** Parte del devengado ya pagada (pagos periódicos cuya fecha ya pasó). */
  pagado: InterestBreakdown
}

/**
 * Intereses ganados desde la apertura hasta `fecha` (incluida la parte del
 * periodo en curso que aún no se paga). Antes de abrir es 0; después del
 * vencimiento es el total.
 *
 * Fórmula: pagos ya causados + capital × ((1 + EA)^(días_en_periodo_actual / base) − 1)
 * Para pago al vencimiento equivale a capital × ((1 + EA)^(días_transcurridos / base) − 1).
 * @example calcularDevengadoCdt({ ...caso, periodicidadPago: 'al_vencimiento' }, '2026-03-02')
 *          // 60 de 180 días → bruto 16.012
 */
export function calcularDevengadoCdt(terms: CdtTerms, fecha: IsoDate): Devengado {
  const diasTotales = terms.plazoDias
  const diasTranscurridos = Math.min(Math.max(diffDays(terms.fechaApertura, fecha), 0), diasTotales)

  const pagados: InterestBreakdown[] = []
  let enCurso: InterestBreakdown = { bruto: 0, retencion: 0, neto: 0 }

  for (const pago of cronogramaPagos(terms)) {
    if (diffDays(pago.fechaPago, fecha) >= 0) {
      pagados.push(pago)
      continue
    }
    const diasEnPeriodo = diffDays(pago.fechaInicio, fecha)
    if (diasEnPeriodo > 0) {
      enCurso = interesesPorDias(terms.montoInvertido, terms.tasaEA, diasEnPeriodo, terms.baseDias)
    }
    break
  }

  const pagado = sumarIntereses(pagados)
  return {
    ...sumarIntereses([pagado, enCurso]),
    pagado,
    diasTranscurridos,
    diasTotales,
    progreso: diasTotales === 0 ? 1 : diasTranscurridos / diasTotales,
  }
}

/**
 * Días que faltan para el vencimiento (negativo si ya venció).
 * @example diasParaVencimiento({ fechaVencimiento: '2026-12-11' }, '2026-12-04') // 7
 */
export function diasParaVencimiento(cdt: Pick<Cdt, 'fechaVencimiento'>, hoy: IsoDate): number {
  return diffDays(hoy, cdt.fechaVencimiento)
}

/**
 * Estado a mostrar: un CDT 'activo' cuya fecha de vencimiento ya llegó se
 * considera 'vencido' aunque el usuario aún no lo haya gestionado.
 * @example estadoEfectivo({ estado: 'activo', fechaVencimiento: '2026-01-01' }, '2026-02-01') // 'vencido'
 */
export function estadoEfectivo(
  cdt: Pick<Cdt, 'estado' | 'fechaVencimiento'>,
  hoy: IsoDate,
): Cdt['estado'] {
  return cdt.estado === 'activo' && diasParaVencimiento(cdt, hoy) <= 0 ? 'vencido' : cdt.estado
}

/** Opciones para renovar un CDT. Lo omitido se hereda del CDT anterior. */
export interface OpcionesRenovacion {
  /** Id del nuevo CDT (lo genera la capa de almacenamiento). */
  nuevoId: string
  tasaEA?: Rate
  plazoDias?: number
  periodicidadPago?: Periodicidad
  baseDias?: BaseDias
  /** Dinero nuevo que se suma al renovar. Por defecto 0. */
  aporteAdicional?: Pesos
  /** Por defecto, la fecha de vencimiento del CDT anterior. */
  fechaApertura?: IsoDate
  /** Si los intereses netos se reinvierten. Por defecto true. */
  reinvertirIntereses?: boolean
}

export interface ResultadoRenovacion {
  anterior: Cdt
  nuevo: Cdt
}

/**
 * Renueva un CDT: el anterior queda 'renovado' y se crea uno nuevo con
 * capital + intereses netos (+ aporte opcional). Un CDT no admite aportes
 * después de abierto; por eso el aporte va siempre al CDT nuevo.
 *
 * Fórmula: capital_nuevo = capital + intereses_netos + aporte
 * @example renovarCdt(cdt1M_10pct_180d, { nuevoId: 'b', aporteAdicional: 500_000 })
 *          // nuevo.montoInvertido = 1_000_000 + 46_857 + 500_000 = 1_546_857
 */
export function renovarCdt(cdt: Cdt, opciones: OpcionesRenovacion): ResultadoRenovacion {
  if (cdt.estado !== 'activo' && cdt.estado !== 'vencido') {
    throw new DomainError(
      'renovacion_estado_invalido',
      `Solo se renueva un CDT activo o vencido (estado actual: ${cdt.estado})`,
    )
  }
  const aporte = opciones.aporteAdicional ?? 0
  if (!Number.isSafeInteger(aporte) || aporte < 0) {
    throw new DomainError('aporte_negativo', `El aporte debe ser un entero ≥ 0: ${aporte}`)
  }

  const intereses = (opciones.reinvertirIntereses ?? true) ? calcularRendimientoCdt(cdt).neto : 0
  const fechaApertura = opciones.fechaApertura ?? cdt.fechaVencimiento
  const plazoDias = opciones.plazoDias ?? cdt.plazoDias

  const nuevo: Cdt = {
    id: opciones.nuevoId,
    bankId: cdt.bankId,
    montoInvertido: cdt.montoInvertido + intereses + aporte,
    tasaEA: opciones.tasaEA ?? cdt.tasaEA,
    plazoDias,
    fechaApertura,
    fechaVencimiento: calcularVencimiento(fechaApertura, plazoDias),
    periodicidadPago: opciones.periodicidadPago ?? cdt.periodicidadPago,
    baseDias: opciones.baseDias ?? cdt.baseDias,
    estado: 'activo',
    renovacionAutomatica: cdt.renovacionAutomatica,
    renovadoDesde: cdt.id,
  }

  return { anterior: { ...cdt, estado: 'renovado' }, nuevo }
}

/**
 * Cadena de renovaciones de un CDT, del más antiguo al indicado.
 * @example historialRenovaciones(todos, 'c') // [a, b, c] si c ← b ← a
 */
export function historialRenovaciones(cdts: readonly Cdt[], id: string): Cdt[] {
  const porId = new Map(cdts.map((c) => [c.id, c]))
  const cadena: Cdt[] = []
  const visitados = new Set<string>()
  let actual = porId.get(id)
  while (actual && !visitados.has(actual.id)) {
    visitados.add(actual.id)
    cadena.unshift(actual)
    actual = actual.renovadoDesde ? porId.get(actual.renovadoDesde) : undefined
  }
  return cadena
}

/**
 * Rentabilidad efectiva del periodo completo del CDT, neta de retención.
 * Útil para comparar bancos con el mismo monto y plazo.
 *
 * Fórmula: neto / capital
 * @example rentabilidadNetaPeriodo(caso) // 0.046857
 */
export function rentabilidadNetaPeriodo(terms: CdtTerms): Rate {
  if (terms.montoInvertido <= 0) return 0
  return calcularRendimientoCdt(terms).neto / terms.montoInvertido
}

/**
 * Tasa efectiva del periodo completo del CDT.
 * @example tasaPeriodoCdt({ tasaEA: 0.10, plazoDias: 180, baseDias: 360 }) // 0.048808…
 */
export function tasaPeriodoCdt(terms: Pick<CdtTerms, 'tasaEA' | 'plazoDias' | 'baseDias'>): Rate {
  return tasaPeriodica(terms.tasaEA, terms.plazoDias, terms.baseDias)
}

/**
 * Construye un CDT a partir de los datos del usuario, derivando el
 * vencimiento y el estado inicial ('activo' por defecto).
 * @example crearCdt(draft, 'id-1').fechaVencimiento // apertura + plazo
 */
export function crearCdt(draft: CdtDraft, id: string): Cdt {
  return {
    ...draft,
    id,
    estado: draft.estado ?? 'activo',
    fechaVencimiento: calcularVencimiento(draft.fechaApertura, draft.plazoDias),
  }
}
