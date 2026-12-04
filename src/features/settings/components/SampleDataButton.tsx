import { RiDatabase2Line } from '@remixicon/react'
import { useState } from 'react'
import { errorMessage, t } from '@/shared/i18n'
import { Button, toast, type ButtonVariant } from '@/shared/ui'
import { dataActions } from '../store/dataActions'

/** Carga 3 bancos ficticios y 4 CDT de ejemplo sin borrar los datos del usuario. */
export function SampleDataButton({ variant = 'secondary' }: { variant?: ButtonVariant }) {
  const [loading, setLoading] = useState(false)

  return (
    <Button
      variant={variant}
      loading={loading}
      onClick={() => {
        setLoading(true)
        dataActions
          .loadSampleData()
          .then(() => {
            toast.success(t.settings.data.sampleLoaded)
          })
          .catch((error: unknown) => {
            toast.error(errorMessage(error))
          })
          .finally(() => {
            setLoading(false)
          })
      }}
    >
      <RiDatabase2Line size={18} aria-hidden="true" />
      {t.settings.data.sample}
    </Button>
  )
}
