import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, Outlet, RouterProvider } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  AuthError,
  setAuthForTesting,
  type AuthService,
  type AuthUser,
} from '@/infrastructure/auth'
import { t } from '@/shared/i18n'
import { authStore, createAuthStore } from '../store/authStore'
import { AuthGate } from './AuthGate'
import { SignInPage } from './SignInPage'

/** Servicio de autenticación falso y controlable. */
function fakeAuth(initial: AuthUser | null = null) {
  let user = initial
  const listeners = new Set<(u: AuthUser | null) => void>()
  const service: AuthService = {
    getUser: vi.fn(() => Promise.resolve(user)),
    onChange: (listener) => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    signIn: vi.fn((email: string, password: string) => {
      if (password !== 'correcta123') {
        return Promise.reject(new AuthError('invalid_credentials', 'bad'))
      }
      user = { id: 'u1', email }
      return Promise.resolve(user)
    }),
    signUp: vi.fn(() => Promise.resolve({ needsConfirmation: true })),
    signOut: vi.fn(() => {
      user = null
      return Promise.resolve()
    }),
  }
  return {
    service,
    emit: (u: AuthUser | null) => {
      listeners.forEach((l) => {
        l(u)
      })
    },
  }
}

afterEach(() => {
  setAuthForTesting(undefined)
  authStore.setState({ status: 'disabled', user: null, error: null })
})

describe('authStore', () => {
  it('sin servicio (modo local) queda deshabilitado', () => {
    expect(createAuthStore(() => null).getState().status).toBe('disabled')
  })

  it('recupera la sesión, ingresa, sale y reacciona a cambios externos', async () => {
    const { service, emit } = fakeAuth()
    const store = createAuthStore(() => service)
    expect(store.getState().status).toBe('loading')
    store.getState().init()
    await vi.waitFor(() => {
      expect(store.getState().status).toBe('signedOut')
    })

    await expect(store.getState().signIn('a@b.co', 'mala')).rejects.toMatchObject({
      code: 'invalid_credentials',
    })
    await store.getState().signIn('a@b.co', 'correcta123')
    expect(store.getState()).toMatchObject({ status: 'signedIn', user: { email: 'a@b.co' } })

    emit(null) // p. ej. la sesión expiró o se cerró en otra pestaña
    expect(store.getState().status).toBe('signedOut')

    await store.getState().signIn('a@b.co', 'correcta123')
    await store.getState().signOut()
    expect(store.getState()).toMatchObject({ status: 'signedOut', user: null })
  })
})

describe('AuthGate y SignInPage', () => {
  function renderApp(path: string, user: AuthUser | null) {
    const fake = fakeAuth(user)
    setAuthForTesting(fake.service)
    authStore.setState({ status: 'loading', user: null, error: null })
    const router = createMemoryRouter(
      [
        {
          path: '/',
          element: (
            <AuthGate fallback={<p>cargando</p>}>
              <Outlet />
            </AuthGate>
          ),
          children: [
            { path: 'cdts', element: <p>mis cdt privados</p> },
            { path: 'ingresar', Component: SignInPage },
          ],
        },
      ],
      { initialEntries: [path] },
    )
    render(<RouterProvider router={router} />)
    return { router, fake, user: userEvent.setup() }
  }

  it('sin sesión redirige a /ingresar recordando a dónde ibas', async () => {
    const { router } = renderApp('/cdts?banco=b1', null)
    expect(await screen.findByRole('heading', { name: t.pages.signIn.title })).toBeInTheDocument()
    expect(screen.queryByText('mis cdt privados')).not.toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/ingresar')
    expect(new URLSearchParams(router.state.location.search).get('siguiente')).toBe(
      '/cdts?banco=b1',
    )
  })

  it('con sesión muestra la ruta protegida', async () => {
    renderApp('/cdts', { id: 'u1', email: 'a@b.co' })
    expect(await screen.findByText('mis cdt privados')).toBeInTheDocument()
  })

  it('credenciales incorrectas muestran un error accesible; las correctas vuelven a la ruta pedida', async () => {
    const { user, router } = renderApp('/ingresar?siguiente=%2Fcdts', null)
    await user.type(await screen.findByLabelText(t.auth.email), 'a@b.co')
    await user.type(screen.getByLabelText(t.auth.password), 'mala-clave')
    await user.click(screen.getByRole('button', { name: t.auth.submitSignIn }))
    expect(await screen.findByRole('alert')).toHaveTextContent(t.auth.errors.invalid_credentials)

    await user.clear(screen.getByLabelText(t.auth.password))
    await user.type(screen.getByLabelText(t.auth.password), 'correcta123')
    await user.click(screen.getByRole('button', { name: t.auth.submitSignIn }))
    expect(await screen.findByText('mis cdt privados')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/cdts')
  })

  it('no redirige a sitios externos con ?siguiente', async () => {
    const { router } = renderApp('/ingresar?siguiente=%2F%2Fevil.example', {
      id: 'u1',
      email: 'a@b.co',
    })
    await vi.waitFor(() => {
      expect(router.state.location.pathname).toBe('/')
    })
  })

  it('crear cuenta pide confirmar el correo', async () => {
    const { user, fake } = renderApp('/ingresar', null)
    await user.click(await screen.findByRole('tab', { name: t.auth.signUpTab }))
    await user.type(screen.getByLabelText(t.auth.email), 'nuevo@b.co')
    await user.type(screen.getByLabelText(t.auth.password), 'segura1234')
    await user.click(screen.getByRole('button', { name: t.auth.submitSignUp }))
    expect(await screen.findByRole('status')).toHaveTextContent(t.auth.checkEmail)
    expect(fake.service.signUp).toHaveBeenCalledWith('nuevo@b.co', 'segura1234')
  })

  it('valida correo y longitud de la contraseña', async () => {
    const { user, fake } = renderApp('/ingresar', null)
    await user.type(await screen.findByLabelText(t.auth.email), 'no-es-correo')
    await user.type(screen.getByLabelText(t.auth.password), 'corta')
    await user.click(screen.getByRole('button', { name: t.auth.submitSignIn }))
    expect(screen.getByText(t.auth.invalidEmail)).toBeInTheDocument()
    expect(screen.getByText(t.auth.shortPassword)).toBeInTheDocument()
    expect(fake.service.signIn).not.toHaveBeenCalled()
  })

  it('muestra y oculta la contraseña con un botón accesible', async () => {
    const { user } = renderApp('/ingresar', null)
    const password = await screen.findByLabelText(t.auth.password)
    expect(password).toHaveAttribute('type', 'password')

    await user.click(screen.getByRole('button', { name: t.auth.showPassword }))
    expect(password).toHaveAttribute('type', 'text')
    const hide = screen.getByRole('button', { name: t.auth.hidePassword })
    expect(hide).toHaveAttribute('aria-pressed', 'true')

    await user.click(hide)
    expect(password).toHaveAttribute('type', 'password')
  })
})
