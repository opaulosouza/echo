import 'server-only'
import { z } from 'zod'
import { AppError } from '@/core/domain/errors'
import type { AccountRole } from '@/core/domain/library'
import type { SpotifyTokens } from '../session/session-data'
import { scopesFor } from './scopes'

export const SPOTIFY_ACCOUNTS_URL = 'https://accounts.spotify.com'
const TOKEN_EXPIRY_MARGIN_MS = 60_000

export interface SpotifyAuthConfig {
  clientId: string
  clientSecret: string
  redirectUri: string
}

export function buildAuthorizeUrl(
  config: SpotifyAuthConfig,
  role: AccountRole,
  state: string,
): string {
  const url = new URL('/authorize', SPOTIFY_ACCOUNTS_URL)
  url.search = new URLSearchParams({
    response_type: 'code',
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    scope: scopesFor(role).join(' '),
    state,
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
  config: SpotifyAuthConfig,
  body: URLSearchParams,
  fetchImpl: typeof fetch,
): Promise<z.infer<typeof tokenResponseSchema>> {
  const credentials = Buffer.from(`${config.clientId}:${config.clientSecret}`).toString('base64')
  let response: Response
  try {
    response = await fetchImpl(new URL('/api/token', SPOTIFY_ACCOUNTS_URL), {
      method: 'POST',
      headers: {
        Authorization: `Basic ${credentials}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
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
  { fetchImpl = fetch, now = Date.now } = {},
): Promise<SpotifyTokens> {
  const token = await requestToken(
    config,
    new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: config.redirectUri,
    }),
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
  config: SpotifyAuthConfig,
  tokens: SpotifyTokens,
  { fetchImpl = fetch, now = Date.now } = {},
): Promise<SpotifyTokens> {
  const token = await requestToken(
    config,
    new URLSearchParams({ grant_type: 'refresh_token', refresh_token: tokens.refreshToken }),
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
