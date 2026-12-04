import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { Bank, CdtDraft } from '@/domain/finance'
import { t } from '@/shared/i18n'
import { emptyCdtFormValues, type CdtFormValues } from '../schemas'
import { CdtForm } from './CdtForm'

const banks: Bank[] = [
  {
    id: 'b1',
    nombre: 'Banco Uno',
    color: '#2563eb',
    tasaEA: 0.1,
    fechaActualizacionTasa: '2026-12-01',
    montoMinimo: 500_000,
    plazosDisponibles: [90, 180],
  },
  {
    id: 'b2',
    nombre: 'Banco Dos',
    color: '#db2777',
    tasaEA: 0.115,
    fechaActualizacionTasa: '2026-12-01',
    montoMinimo: 0,
    plazosDisponibles: [360],
  },
]

function setup(
  props: { initialValues?: CdtFormValues; montoBloqueado?: boolean; mode?: 'create' | 'edit' } = {},
) {
  const onSubmit = vi.fn<(draft: CdtDraft) => void>()
  const user = userEvent.setup()
  render(
    <CdtForm
      banks={banks}
      mode={props.mode ?? 'create'}
      initialValues={props.initialValues ?? emptyCdtFormValues('2026-01-01', banks[0])}
      montoBloqueado={props.montoBloqueado ?? false}
      onSubmit={onSubmit}
    />,
  )
  const preview = () => {
    const heading = screen.getByRole('heading', { name: t.cdt.preview.title })
    const card = heading.closest('section')
    if (!card) throw new Error('Falta la vista previa')
    return within(card)
  }
  return { user, onSubmit, preview }
}

describe('CdtForm', () => {
  it('muestra el caso de prueba en la vista previa en vivo', async () => {
    const { user, preview } = setup()
    expect(preview().getByText(t.cdt.preview.empty)).toBeInTheDocument()

    await user.type(screen.getByLabelText(t.cdt.fields.amount), '1000000')
    await user.type(screen.getByLabelText(t.cdt.fields.term), '180')

    expect(screen.getByLabelText(t.cdt.fields.amount)).toHaveValue('1.000.000')
    const p = preview()
    expect(p.getByText('$48.809')).toBeInTheDocument()
    expect(p.getByText('-$1.952')).toBeInTheDocument()
    expect(p.getByText('+$46.857')).toBeInTheDocument()
    expect(p.getByText('$1.046.857')).toBeInTheDocument()
    expect(p.getByText('30 jun 2026')).toBeInTheDocument()
    expect(p.getByText('9,57% NMV')).toBeInTheDocument()
  })

  it('envía el borrador del dominio con tasa en fracción y pesos enteros', async () => {
    const { user, onSubmit } = setup()
    await user.type(screen.getByLabelText(t.cdt.fields.amount), '2.500.000')
    const tasa = screen.getByLabelText(t.cdt.fields.rate)
    await user.clear(tasa)
    await user.type(tasa, '10,5')
    await user.type(screen.getByLabelText(t.cdt.fields.term), '360')
    await user.selectOptions(screen.getByLabelText(t.cdt.fields.payment), 'mensual')
    await user.click(screen.getByRole('button', { name: t.cdt.form.submitCreate }))

    expect(onSubmit).toHaveBeenCalledOnce()
    expect(onSubmit.mock.calls[0]?.[0]).toEqual({
      bankId: 'b1',
      montoInvertido: 2_500_000,
      tasaEA: 0.105,
      plazoDias: 360,
      fechaApertura: '2026-01-01',
      periodicidadPago: 'mensual',
      baseDias: 360,
      renovacionAutomatica: false,
      estado: 'activo',
    })
  })

  it('muestra errores accesibles y no envía si faltan datos', async () => {
    const { user, onSubmit } = setup()
    await user.click(screen.getByRole('button', { name: t.cdt.form.submitCreate }))

    const monto = screen.getByLabelText(t.cdt.fields.amount)
    expect(monto).toHaveAttribute('aria-invalid', 'true')
    expect(monto).toHaveAccessibleDescription(new RegExp(t.validation.amount))
    expect(screen.getByText(t.validation.term)).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('aplica las reglas del dominio: periodo de pago mayor que el plazo', async () => {
    const { user, onSubmit } = setup()
    await user.type(screen.getByLabelText(t.cdt.fields.amount), '1000000')
    await user.type(screen.getByLabelText(t.cdt.fields.term), '90')
    await user.selectOptions(screen.getByLabelText(t.cdt.fields.payment), 'semestral')
    await user.click(screen.getByRole('button', { name: t.cdt.form.submitCreate }))

    expect(screen.getByText(t.validation.periodicityTooLong)).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('al cambiar de banco propone su tasa si el usuario no la escribió', async () => {
    const { user } = setup()
    expect(screen.getByLabelText(t.cdt.fields.rate)).toHaveValue('10')
    await user.selectOptions(screen.getByLabelText(t.cdt.fields.bank), 'b2')
    expect(screen.getByLabelText(t.cdt.fields.rate)).toHaveValue('11,5')
  })

  it('avisa (sin bloquear) si el monto es menor al mínimo del banco', async () => {
    const { user } = setup()
    await user.type(screen.getByLabelText(t.cdt.fields.amount), '100000')
    expect(screen.getByText(/Por debajo del monto mínimo del banco \(\$500\.000\)/)).toBeVisible()
  })

  it('bloquea el monto de un CDT renovado', () => {
    setup({
      mode: 'edit',
      montoBloqueado: true,
      initialValues: { ...emptyCdtFormValues('2026-01-01', banks[0]), monto: '1.000.000' },
    })
    expect(screen.getByLabelText(t.cdt.fields.amount)).toHaveAttribute('readonly')
    expect(screen.getByText(t.cdt.hints.amountLocked)).toBeInTheDocument()
    expect(screen.getByLabelText(t.cdt.fields.status)).toBeInTheDocument()
  })
})
