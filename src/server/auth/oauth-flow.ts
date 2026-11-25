import 'server-only'
import { randomBytes, timingSafeEqual } from 'node:crypto'
import { isAppError } from '@/core/domain/errors'
import type { AccountRole } from '@/core/domain/library'
import type { AuthErrorCode } from '@/shared/contracts'
import { getEnv, requireSpotifyConfig } from '../config/env'
import { consumeOAuthState, getSession, storeOAuthState } from '../session/session'
import { buildAuthorizeUrl, exchangeCode } from '../spotify/auth'
import { SpotifyHttpClient } from '../spotify/http-client'
import { SpotifyMusicGateway } from '../spotify/spotify-gateway'
import { connectAccount } from './accounts'

export function transferPageUrl(params: Record<string, string>): string {
  const url = new URL('/transfer', getEnv().appOrigin)
  url.search = new URLSearchParams(params).toString()
  return url.toString()
}

export async function startLogin(role: AccountRole): Promise<string> {
  if (!getEnv().spotify) return transferPageUrl({ error: 'NOT_CONFIGURED' })
  const config = requireSpotifyConfig()
  const state = randomBytes(24).toString('base64url')
  await storeOAuthState({ state, role })
  return buildAuthorizeUrl(config, role, state)
}

function sameState(expected: string, received: string): boolean {
  const a = Buffer.from(expected)
  const b = Buffer.from(received)
  return a.length === b.length && timingSafeEqual(a, b)
}

export async function completeLogin(params: URLSearchParams): Promise<string> {
  const saved = await consumeOAuthState()
  const fail = (error: AuthErrorCode, role?: AccountRole) =>
    transferPageUrl(role ? { error, role } : { error })

  if (!getEnv().spotify) return fail('NOT_CONFIGURED')
  const receivedState = params.get('state')
  if (!saved || !receivedState || !sameState(saved.state, receivedState)) {
    return fail('INVALID_STATE')
  }
  if (params.get('error')) return fail('ACCESS_DENIED', saved.role)
  const code = params.get('code')
  if (!code) return fail('INVALID_STATE', saved.role)

  try {
    const config = requireSpotifyConfig()
    const tokens = await exchangeCode(config, code)
    const client = new SpotifyHttpClient({
      tokens: {
        getAccessToken: async () => tokens.accessToken,
        refreshAccessToken: async () => tokens.accessToken,
      },
    })
    const profile = await new SpotifyMusicGateway({ client, currentUserId: '' }).getProfile()

    const session = await getSession()
    const result = connectAccount(session, saved.role, { provider: 'spotify', profile, tokens })
    if (result === 'same_account') return fail('SAME_ACCOUNT', saved.role)
    await session.save()
    return transferPageUrl({ connected: saved.role })
  } catch (error) {
    if (isAppError(error, 'ACCOUNT_NOT_ALLOWED')) return fail('ACCOUNT_NOT_ALLOWED', saved.role)
    console.error(error)
    return fail('UPSTREAM', saved.role)
  }
}
