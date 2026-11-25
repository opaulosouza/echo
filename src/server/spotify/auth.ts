import 'server-only'
import { createHash, randomBytes } from 'node:crypto'
import { z } from 'zod'
import { AppError } from '@/core/domain/errors'
import type { AccountRole } from '@/core/domain/library'
import type { SpotifyTokens } from '../session/session-data'
import { scopesFor } from './scopes'

export const SPOTIFY_ACCOUNTS_URL = 'https://accounts.spotify.com'
const TOKEN_EXPIRY_MARGIN_MS = 60_000

export interface SpotifyAuthConfig {
  clientId: string
  redirectUri: string
}

export interface PkcePair {
  verifier: string
  challenge: string
}

export function createPkcePair(): PkcePair {
  const verifier = randomBytes(48).toString('base64url')
  const challenge = createHash('sha256').update(verifier).digest('base64url')
  return { verifier, challenge }
}

export function buildAuthorizeUrl(
  config: SpotifyAuthConfig,
  role: AccountRole,
  state: string,
  codeChallenge: string,
): string {
  const url = new URL('/authorize', SPOTIFY_ACCOUNTS_URL)
  url.search = new URLSearchParams({
    response_type: 'code',
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    scope: scopesFor(role).join(' '),
    state,
    code_challenge_method: 'S256',
    code_challenge: codeChallenge,
    show_dialog: 'true',
  }).toString()
  return url.toString()
}

const tokenResponseSchema = z.object({
  access_token: z.string().min(1),
  expires_in: z.number().positive(),
  refresh_token: z.string().min(1).optional(),
})

async function requestToken(
  clientId: string,
  params: Record<string, string>,
  fetchImpl: typeof fetch,
): Promise<z.infer<typeof tokenResponseSchema>> {
  const body = new URLSearchParams({ ...params, client_id: clientId })
  let response: Response
  try {
    response = await fetchImpl(new URL('/api/token', SPOTIFY_ACCOUNTS_URL), {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
      cache: 'no-store',
    })
  } catch (error) {
    throw new AppError('UPSTREAM', 'Could not reach Spotify accounts service', { cause: error })
  }
  if (response.status === 400 || response.status === 401) {
    throw new AppError('SESSION_EXPIRED', 'Spotify rejected the authorization. Please reconnect.')
  }
  if (!response.ok) {
    throw new AppError('UPSTREAM', `Spotify accounts service failed (${response.status})`)
  }
  const parsed = tokenResponseSchema.safeParse(await response.json().catch(() => null))
  if (!parsed.success) throw new AppError('UPSTREAM', 'Unexpected token response from Spotify')
  return parsed.data
}

export async function exchangeCode(
  config: SpotifyAuthConfig,
  code: string,
  codeVerifier: string,
  { fetchImpl = fetch, now = Date.now } = {},
): Promise<SpotifyTokens> {
  const token = await requestToken(
    config.clientId,
    {
      grant_type: 'authorization_code',
      code,
      redirect_uri: config.redirectUri,
      code_verifier: codeVerifier,
    },
    fetchImpl,
  )
  if (!token.refresh_token) throw new AppError('UPSTREAM', 'Spotify did not return a refresh token')
  return {
    accessToken: token.access_token,
    refreshToken: token.refresh_token,
    expiresAt: now() + token.expires_in * 1000,
  }
}

export async function refreshTokens(
  clientId: string,
  tokens: SpotifyTokens,
  { fetchImpl = fetch, now = Date.now } = {},
): Promise<SpotifyTokens> {
  const token = await requestToken(
    clientId,
    { grant_type: 'refresh_token', refresh_token: tokens.refreshToken },
    fetchImpl,
  )
  return {
    accessToken: token.access_token,
    refreshToken: token.refresh_token ?? tokens.refreshToken,
    expiresAt: now() + token.expires_in * 1000,
  }
}

export function isExpiringSoon(tokens: SpotifyTokens, now = Date.now()): boolean {
  return tokens.expiresAt - TOKEN_EXPIRY_MARGIN_MS <= now
}
