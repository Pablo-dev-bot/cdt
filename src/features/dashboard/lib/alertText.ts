import { dias, fmt, t } from '@/shared/i18n'
import { formatPesos, formatPorcentaje } from '@/shared/lib/format'
import type { AlertaVista } from './portfolioData'

/** Texto de una alerta (presentación; los datos ya vienen calculados). */
export function alertText({ alerta, institucion }: AlertaVista): string {
  const banco = institucion ?? t.dashboard.alerts.unknownBank
  switch (alerta.tipo) {
    case 'vencimiento_proximo':
      return fmt(t.dashboard.alerts.maturity, {
        banco,
        cuando:
          alerta.diasRestantes === 0
            ? t.dashboard.alerts.today
            : fmt(t.dashboard.alerts.inDays, { dias: dias(alerta.diasRestantes) }),
      })
    case 'vencido_sin_gestionar':
      return fmt(t.dashboard.alerts.overdue, { banco, dias: dias(alerta.diasVencido) })
    case 'limite_fogafin':
      return fmt(t.dashboard.alerts.fogafin, {
        banco,
        monto: formatPesos(alerta.capital),
        exceso: formatPesos(alerta.exceso),
      })
    case 'tasa_desactualizada':
      return fmt(t.dashboard.alerts.staleRate, { banco, dias: dias(alerta.diasSinActualizar) })
    case 'tasa_real_negativa':
      return fmt(t.dashboard.alerts.negativeReal, { tasa: formatPorcentaje(alerta.tasaReal) })
  }
}
