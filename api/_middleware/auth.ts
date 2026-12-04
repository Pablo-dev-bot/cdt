import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from 'jose'
import { StorageError } from '../../src/infrastructure/storage/errors'

/** Verifica un token y devuelve el id del usuario (claim `sub`). Lanza si no es válido. */
export type VerifyToken = (token: string) => Promise<string>

export interface ClerkVerifierOptions {
  /** Emisor del token de Clerk, p. ej. https://tu-app.clerk.accounts.dev */
  issuer: string
  /** JWKS; por defecto `${issuer}/.well-known/jwks.json`. Inyectable en pruebas. */
  keys?: JWTVerifyGetKey
  /** Orígenes permitidos en el claim `azp` (vacío = no se comprueba). */
  authorizedParties?: readonly string[]
}

/**
 * Verifica los JWT de sesión de Clerk con sus claves públicas (JWKS):
 * firma RS256, emisor, expiración y, opcionalmente, el origen (`azp`).
 */
export function createClerkVerifier({
  issuer,
  keys,
  authorizedParties = [],
}: ClerkVerifierOptions): VerifyToken {
  const issuerUrl = issuer.replace(/\/+$/, '')
  const jwks = keys ?? createRemoteJWKSet(new URL(`${issuerUrl}/.well-known/jwks.json`))
  return async (token) => {
    try {
      const { payload } = await jwtVerify(token, jwks, {
        issuer: issuerUrl,
        algorithms: ['RS256'],
        clockTolerance: 5,
      })
      if (!payload.sub) throw new Error('Token sin sub')
      const azp = typeof payload['azp'] === 'string' ? payload['azp'] : undefined
      if (authorizedParties.length > 0 && (!azp || !authorizedParties.includes(azp))) {
        throw new Error('Origen no autorizado')
      }
      return payload.sub
    } catch (error) {
      throw new StorageError('unauthorized', 'Sesión inválida o vencida', { cause: error })
    }
  }
}

/** Extrae el token de `Authorization: Bearer <token>`. */
export function bearerToken(header: string | undefined): string | null {
  const match = /^Bearer\s+(.+)$/i.exec(header ?? '')
  return match?.[1]?.trim() ?? null
}
