import { zodResolver } from '@hookform/resolvers/zod'
import { RiMailCheckLine } from '@remixicon/react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { useSearchParams } from 'react-router'
import { AuthError, getAuth } from '@/infrastructure/auth'
import { t } from '@/shared/i18n'
import { Button, Field, PageHeader, Tabs, TextInput, toast } from '@/shared/ui'
import { authStore } from '../store/authStore'
import { ProviderSignIn } from './ProviderSignIn'

type Mode = 'signIn' | 'signUp'

const schema = z.object({
  email: z.email(t.auth.invalidEmail),
  password: z.string().min(8, t.auth.shortPassword),
})
type Values = z.infer<typeof schema>

function authMessage(error: unknown): string {
  return error instanceof AuthError ? t.auth.errors[error.code] : t.auth.errors.unavailable
}

function AuthForm({ mode }: { mode: Mode }) {
  const [message, setMessage] = useState<{ tone: 'error' | 'info'; text: string } | null>(null)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(schema), mode: 'onTouched' })

  const submit = async ({ email, password }: Values) => {
    setMessage(null)
    try {
      if (mode === 'signIn') {
        await authStore.getState().signIn(email, password)
        toast.success(t.auth.welcome)
      } else {
        const { needsConfirmation } = await authStore.getState().signUp(email, password)
        if (needsConfirmation) setMessage({ tone: 'info', text: t.auth.checkEmail })
        else toast.success(t.auth.welcome)
      }
    } catch (error) {
      setMessage({ tone: 'error', text: authMessage(error) })
    }
  }

  return (
    <form
      noValidate
      onSubmit={(event) => {
        void handleSubmit(submit)(event)
      }}
      className="grid gap-4"
    >
      <Field label={t.auth.email} error={errors.email?.message}>
        {(a11y) => (
          <TextInput
            {...a11y}
            type="email"
            autoComplete="email"
            inputMode="email"
            {...register('email')}
          />
        )}
      </Field>
      <Field
        label={t.auth.password}
        error={errors.password?.message}
        hint={mode === 'signUp' ? t.auth.passwordHint : undefined}
      >
        {(a11y) => (
          <TextInput
            {...a11y}
            type="password"
            autoComplete={mode === 'signIn' ? 'current-password' : 'new-password'}
            {...register('password')}
          />
        )}
      </Field>
      {message && (
        <p
          role={message.tone === 'error' ? 'alert' : 'status'}
          className={
            message.tone === 'error'
              ? 'text-sm font-medium text-risk'
              : 'flex items-start gap-2 rounded-xl bg-gain/10 p-3 text-sm font-medium text-gain'
          }
        >
          {message.tone === 'info' && (
            <RiMailCheckLine size={18} aria-hidden="true" className="mt-0.5 shrink-0" />
          )}
          {message.text}
        </p>
      )}
      <Button type="submit" loading={isSubmitting}>
        {isSubmitting
          ? t.auth.signingIn
          : mode === 'signIn'
            ? t.auth.submitSignIn
            : t.auth.submitSignUp}
      </Button>
    </form>
  )
}

/** Ingreso y registro con correo y contraseña. */
export function SignInPage() {
  const [mode, setMode] = useState<Mode>('signIn')
  const [params] = useSearchParams()
  const initError = authStore.getState().error
  const mount = getAuth()?.mountSignIn
  const next = params.get('siguiente')
  const redirectTo = next?.startsWith('/') && !next.startsWith('//') ? next : '/'

  if (mount) {
    return (
      <div className="mx-auto max-w-md">
        <PageHeader title={t.pages.signIn.title} description={t.pages.signIn.description} />
        <ProviderSignIn mount={mount} redirectTo={redirectTo} />
      </div>
    )
  }

  return (
    <section className="glass-card mx-auto max-w-md p-5 sm:p-7">
      <PageHeader title={t.pages.signIn.title} description={t.pages.signIn.description} />
      <div>
        {initError?.code === 'not_configured' && (
          <p role="alert" className="mb-4 text-sm font-medium text-risk">
            {t.auth.errors.not_configured}
          </p>
        )}
        <Tabs<Mode>
          label={t.auth.tabs}
          value={mode}
          onChange={setMode}
          tabs={[
            { id: 'signIn', label: t.auth.signInTab, panel: <AuthForm mode="signIn" /> },
            { id: 'signUp', label: t.auth.signUpTab, panel: <AuthForm mode="signUp" /> },
          ]}
        />
      </div>
    </section>
  )
}
