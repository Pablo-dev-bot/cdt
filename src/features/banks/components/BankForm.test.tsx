import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { hoyIso } from '@/domain/finance'
import type { BankDraft } from '@/infrastructure/storage'
import { t } from '@/shared/i18n'
import { emptyBankFormValues } from '../schemas'
import { BankForm } from './BankForm'

describe('BankForm', () => {
  it('convierte el texto en un BankDraft válido', async () => {
    const onSubmit = vi.fn<(draft: BankDraft) => void>()
    const user = userEvent.setup()
    render(
      <BankForm
        initialValues={{ ...emptyBankFormValues('2026-01-01'), plazos: '' }}
        onSubmit={onSubmit}
      />,
    )

    await user.type(screen.getByLabelText(t.bank.fields.name), '  Banco Nuevo ')
    await user.type(screen.getByLabelText(t.bank.fields.rate), '11,25')
    await user.type(screen.getByLabelText(new RegExp(t.bank.fields.minimum)), '1000000')
    await user.type(screen.getByLabelText(t.bank.fields.terms), '360, 90 180')
    await user.click(screen.getByRole('button', { name: t.common.save }))

    expect(onSubmit.mock.calls[0]?.[0]).toEqual({
      nombre: 'Banco Nuevo',
      color: '#257de0',
      tasaEA: 0.1125,
      // Al escribir la tasa, la fecha de actualización pasa a hoy.
      fechaActualizacionTasa: hoyIso(),
      montoMinimo: 1_000_000,
      plazosDisponibles: [90, 180, 360],
    })
  })

  it('valida nombre, tasa y plazos', async () => {
    const onSubmit = vi.fn()
    const user = userEvent.setup()
    render(
      <BankForm
        initialValues={{ ...emptyBankFormValues('2026-01-01'), plazos: '90, abc' }}
        onSubmit={onSubmit}
      />,
    )
    await user.click(screen.getByRole('button', { name: t.common.save }))
    expect(screen.getByText(t.validation.name)).toBeInTheDocument()
    expect(screen.getByText(t.validation.rate)).toBeInTheDocument()
    expect(screen.getByText(t.validation.terms)).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })
})
