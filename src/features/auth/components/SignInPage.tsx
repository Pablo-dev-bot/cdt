import { zodResolver } from '@hookform/resolvers/zod'
import {
  RiArrowRightLine,
  RiEyeLine,
  RiEyeOffLine,
  RiLockLine,
  RiMailCheckLine,
  RiMailLine,
} from '@remixicon/react'
import { useState, type CSSProperties } from 'react'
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

/** Orden de aparición escalonada de un bloque (ver .auth-item en index.css). */
const stagger = (i: number) => ({ '--i': i }) as CSSProperties

const fieldIcon =
  'pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-fg-muted transition-colors peer-focus:text-brand'

function AuthForm({ mode }: { mode: Mode }) {
  const [showPassword, setShowPassword] = useState(false)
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
          <div className="relative">
            <TextInput
              {...a11y}
              type="email"
              autoComplete="email"
              inputMode="email"
              className="peer pl-11"
              {...register('email')}
            />
            <RiMailLine size={18} aria-hidden="true" className={fieldIcon} />
          </div>
        )}
      </Field>
      <Field
        label={t.auth.password}
        error={errors.password?.message}
        hint={mode === 'signUp' ? t.auth.passwordHint : undefined}
      >
        {(a11y) => (
          <div className="relative">
            <TextInput
              {...a11y}
              type={showPassword ? 'text' : 'password'}
              autoComplete={mode === 'signIn' ? 'current-password' : 'new-password'}
              className="peer pr-12 pl-11"
              {...register('password')}
            />
            <RiLockLine size={18} aria-hidden="true" className={fieldIcon} />
            <button
              type="button"
              aria-label={showPassword ? t.auth.hidePassword : t.auth.showPassword}
              aria-pressed={showPassword}
              onClick={() => {
                setShowPassword((v) => !v)
              }}
              className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-r-xl text-fg-muted transition-colors hover:text-brand"
            >
              {showPassword ? (
                <RiEyeOffLine size={18} aria-hidden="true" />
              ) : (
                <RiEyeLine size={18} aria-hidden="true" />
              )}
            </button>
          </div>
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
      <Button type="submit" loading={isSubmitting} className="auth-submit mt-1">
        {isSubmitting
          ? t.auth.signingIn
          : mode === 'signIn'
            ? t.auth.submitSignIn
            : t.auth.submitSignUp}
        {!isSubmitting && (
          <RiArrowRightLine size={18} aria-hidden="true" className="auth-submit__arrow" />
        )}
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
    <div className="mt-6">
      <header className="auth-item mb-6 text-center" style={stagger(1)}>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{t.pages.signIn.title}</h1>
        <p className="mt-1 text-sm text-fg-muted">{t.pages.signIn.description}</p>
      </header>
      {initError?.code === 'not_configured' && (
        <p role="alert" className="mb-4 text-sm font-medium text-risk">
          {t.auth.errors.not_configured}
        </p>
      )}
      <div className="auth-item" style={stagger(2)}>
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
    </div>
  )
}
