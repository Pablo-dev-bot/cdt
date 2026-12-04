/**
 * API pública del dominio financiero: funciones puras, sin React ni almacenamiento.
 * Los componentes nunca calculan: llaman a estas funciones (vía hooks o stores).
 */
export * from './types'
export * from './constants'
export { toPesos, sumPesos, esPesosValidos } from './money'
export { parseIsoDate, toIsoDate, addDaysIso, diffDays, hoyIso, esIsoDateValida } from './dates'
export { DomainError, type DomainErrorCode } from './errors'
export {
  tasaPeriodica,
  eaANominalMensual,
  nominalMensualAEa,
  tasaReal,
  tasaMensual,
  aplicarRetencion,
  interesesPorDias,
  sumarIntereses,
} from './rates'
export {
  calcularVencimiento,
  diasPorPeriodo,
  cronogramaPagos,
  calcularRendimientoCdt,
  calcularDevengadoCdt,
  diasParaVencimiento,
  estadoEfectivo,
  renovarCdt,
  historialRenovaciones,
  rentabilidadNetaPeriodo,
  tasaPeriodoCdt,
  crearCdt,
  type CdtTerms,
  type PagoIntereses,
  type Devengado,
  type OpcionesRenovacion,
  type ResultadoRenovacion,
} from './cdt'
export {
  posicionesActivas,
  capitalInvertido,
  tasaPromedioPonderada,
  distribucionPorInstitucion,
  vencimientosPorMes,
  proximoVencimiento,
  progresoMeta,
  resumenPortafolio,
  type Posicion,
  type ParticipacionInstitucion,
  type VencimientosMes,
  type ProgresoMeta,
  type ResumenPortafolio,
} from './portfolio'
export {
  proyectarAhorro,
  type ParametrosProyeccion,
  type PuntoProyeccion,
  type Proyeccion,
} from './projections'
export { generarAlertas, type Alerta, type Severidad, type EntradaAlertas } from './alerts'
export {
  filtrarCdts,
  accionesCdt,
  estadoTasaBanco,
  contarCdtsPorBanco,
  ORDENES_CDT,
  type OrdenCdt,
  type FiltroCdt,
  type AccionesCdt,
} from './cdtList'
export {
  compararBancos,
  mesParaMeta,
  type EscenarioComparacion,
  type OpcionComparada,
} from './simulator'
