import {
  diffDays,
  distribucionPorInstitucion,
  estadoTasaBanco,
  generarAlertas,
  proyectarAhorro,
  resumenPortafolio,
  vencimientosPorMes,
  type Alerta,
  type Bank,
  type IsoDate,
  type ParticipacionInstitucion,
  type Posicion,
  type Proyeccion,
  type Rate,
  type ResumenPortafolio,
  type Settings,
  type VencimientosMes,
} from '@/domain/finance'

/** Nombre y color de un banco/entidad; vacío si se eliminó. */
export interface Institucion {
  nombre: string | null
  color: string | null
}

export interface AlertaVista {
  alerta: Alerta
  /** Nombre de la entidad relacionada, si aplica. */
  institucion: string | null
  /** A dónde lleva la alerta. */
  path: string
}

export interface TasaBanco {
  id: string
  nombre: string
  tasaEA: Rate
  fechaActualizacionTasa: IsoDate
  desactualizada: boolean
}

export interface ProximoVencimiento {
  posicion: Posicion
  institucion: Institucion
  diasRestantes: number
  path: string
}

/** Todo lo que necesitan los widgets del dashboard, ya calculado. */
export interface PortfolioData {
  hoy: IsoDate
  settings: Settings
  posiciones: Posicion[]
  resumen: ResumenPortafolio
  distribucion: (ParticipacionInstitucion & Institucion)[]
  vencimientos: VencimientosMes[]
  proyeccion: Proyeccion
  tasasBancos: TasaBanco[]
  alertas: AlertaVista[]
  proximo: ProximoVencimiento | null
}

export interface PortfolioInput {
  posiciones: Posicion[]
  banks: readonly Bank[]
  settings: Settings
  hoy: IsoDate
  /** Ruta al detalle de una posición. */
  detailPath: (posicionId: string) => string
}

/**
 * Calcula los datos del dashboard con funciones del dominio. Es independiente
 * del tipo de inversión: solo trabaja con `Posicion`.
 */
export function buildPortfolioData({
  posiciones,
  banks,
  settings,
  hoy,
  detailPath,
}: PortfolioInput): PortfolioData {
  const bankById = new Map(banks.map((b) => [b.id, b]))
  const institucion = (id: string): Institucion => {
    const bank = bankById.get(id)
    return { nombre: bank?.nombre ?? null, color: bank?.color ?? null }
  }
  const posicionById = new Map(posiciones.map((p) => [p.id, p]))
  const resumen = resumenPortafolio(posiciones, hoy, settings)

  const alertas = generarAlertas({ posiciones, bancos: banks, settings, hoy }).map(
    (alerta): AlertaVista => {
      switch (alerta.tipo) {
        case 'vencimiento_proximo':
        case 'vencido_sin_gestionar': {
          const posicion = posicionById.get(alerta.posicionId)
          return {
            alerta,
            institucion: posicion ? institucion(posicion.institucionId).nombre : null,
            path: detailPath(alerta.posicionId),
          }
        }
        case 'limite_fogafin':
          return {
            alerta,
            institucion: institucion(alerta.institucionId).nombre,
            path: `/cdts?banco=${encodeURIComponent(alerta.institucionId)}`,
          }
        case 'tasa_desactualizada':
          return {
            alerta,
            institucion: institucion(alerta.bankId).nombre,
            path: `/bancos/${encodeURIComponent(alerta.bankId)}/editar`,
          }
        case 'tasa_real_negativa':
          return { alerta, institucion: null, path: '/ajustes' }
      }
    },
  )

  const proximo = resumen.proximoVencimiento
  return {
    hoy,
    settings,
    posiciones,
    resumen,
    distribucion: distribucionPorInstitucion(posiciones).map((d) => ({
      ...d,
      ...institucion(d.institucionId),
    })),
    vencimientos: vencimientosPorMes(posiciones),
    proyeccion: proyectarAhorro({
      capitalInicial: resumen.valorActual,
      aporteMensual: settings.aporteMensual,
      tasaEA: resumen.tasaPromedioPonderada ?? 0,
      inflacionAnual: settings.inflacionAnual,
    }),
    tasasBancos: banks
      .map((b) => ({
        id: b.id,
        nombre: b.nombre,
        tasaEA: b.tasaEA,
        fechaActualizacionTasa: b.fechaActualizacionTasa,
        desactualizada: estadoTasaBanco(b, hoy).desactualizada,
      }))
      .sort((a, b) => b.tasaEA - a.tasaEA || a.nombre.localeCompare(b.nombre, 'es')),
    alertas,
    proximo:
      proximo?.fechaVencimiento != null
        ? {
            posicion: proximo,
            institucion: institucion(proximo.institucionId),
            diasRestantes: diffDays(hoy, proximo.fechaVencimiento),
            path: detailPath(proximo.id),
          }
        : null,
  }
}
