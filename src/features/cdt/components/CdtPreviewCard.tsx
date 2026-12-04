import { RiEyeLine } from '@remixicon/react'
import { fmt, t } from '@/shared/i18n'
import { cn } from '@/shared/lib/cn'
import { formatFecha, formatPesos, formatTasaNmv } from '@/shared/lib/format'
import { Card, StatRow } from '@/shared/ui'
import type { CdtPreview } from '../hooks/useCdtPreview'

/** Resumen en vivo del CDT que se está registrando. */
export function CdtPreviewCard({
  preview,
  className,
}: {
  preview: CdtPreview | null
  className?: string
}) {
  return (
    <Card aria-live="polite" className={cn('lg:sticky lg:top-8', className)}>
      <h2 className="mb-3 flex items-center gap-2 font-semibold">
        <RiEyeLine size={18} aria-hidden="true" className="text-brand" />
        {t.cdt.preview.title}
      </h2>
      {preview ? (
        <>
          <dl className="divide-y divide-border">
            <StatRow
              label={t.cdt.fields.maturityDate}
              value={formatFecha(preview.fechaVencimiento)}
            />
            <StatRow label={t.cdt.fields.nominalRate} value={formatTasaNmv(preview.nmv)} />
            <StatRow label={t.cdt.preview.gross} value={formatPesos(preview.rendimiento.bruto)} />
            <StatRow
              label={t.cdt.preview.withholding}
              value={`-${formatPesos(preview.rendimiento.retencion)}`}
            />
            <StatRow
              label={t.cdt.preview.net}
              value={`+${formatPesos(preview.rendimiento.neto)}`}
              tone="gain"
              emphasis
            />
            <StatRow label={t.cdt.preview.total} value={formatPesos(preview.total)} />
          </dl>
          {preview.periodicidad !== 'al_vencimiento' && (
            <p className="mt-3 text-xs text-fg-muted">
              {fmt(t.cdt.preview.periodicNote, {
                periodicidad: t.cdt.periodicidad[preview.periodicidad].toLowerCase(),
                n: preview.numeroPagos,
              })}
            </p>
          )}
        </>
      ) : (
        <p className="text-sm text-fg-muted">{t.cdt.preview.empty}</p>
      )}
    </Card>
  )
}
