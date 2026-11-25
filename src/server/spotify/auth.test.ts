import { describe, expect, it } from 'vitest'
import { createFetchMock, emptyResponse, jsonResponse } from '../../../test/fixtures/fetch-mock'
import { isAppError } from '@/core/domain/errors'
import { buildAuthorizeUrl, exchangeCode, isExpiringSoon, refreshTokens } from './auth'

const config = {
  clientId: 'cid',
  clientSecret: 'csecret',
  redirectUri: 'http://127.0.0.1:3000/api/auth/callback',
}

describe('buildAuthorizeUrl', () => {
  it('asks for the role scopes, state and the account picker', () => {
    const url = new URL(buildAuthorizeUrl(config, 'source', 'state123'))
    expect(url.origin + url.pathname).toBe('https://accounts.spotify.com/authorize')
    expect(url.searchParams.get('response_type')).toBe('code')
    expect(url.searchParams.get('show_dialog')).toBe('true')
    expect(url.searchParams.get('state')).toBe('state123')
    expect(url.searchParams.get('redirect_uri')).toBe(config.redirectUri)
    expect(url.searchParams.get('scope')).toContain('user-library-read')
    expect(url.searchParams.get('scope')).not.toContain('modify')
  })

  it('asks the destination for write scopes', () => {
    const scope = new URL(buildAuthorizeUrl(config, 'destination', 's')).searchParams.get('scope')
    expect(scope).toContain('playlist-modify-private')
    expect(scope).toContain('ugc-image-upload')
  })
})

describe('token requests', () => {
  it('exchanges the code with basic auth', async () => {
    const { fetchImpl, requests } = createFetchMock(() =>
      jsonResponse({ access_token: 'a', expires_in: 3600, refresh_token: 'r' }),
    )
    const tokens = await exchangeCode(config, 'code1', { fetchImpl, now: () => 1000 })
    expect(tokens).toEqual({ accessToken: 'a', refreshToken: 'r', expiresAt: 3_601_000 })
    const request = requests[0]
    expect(request?.url.toString()).toBe('https://accounts.spotify.com/api/token')
    expect(request?.headers.get('authorization')).toBe(`Basic ${btoa('cid:csecret')}`)
    expect(new URLSearchParams(request?.body ?? '').get('grant_type')).toBe('authorization_code')
  })

  it('requires a refresh token on the first exchange', async () => {
    const { fetchImpl } = createFetchMock(() =>
      jsonResponse({ access_token: 'a', expires_in: 3600 }),
    )
    await expect(exchangeCode(config, 'c', { fetchImpl })).rejects.toThrow('refresh token')
  })

  it('keeps the old refresh token when Spotify does not rotate it', async () => {
    const { fetchImpl, requests } = createFetchMock(() =>
      jsonResponse({ access_token: 'b', expires_in: 60 }),
    )
    const tokens = await refreshTokens(
      config,
      { accessToken: 'a', refreshToken: 'r', expiresAt: 0 },
      { fetchImpl, now: () => 0 },
    )
    expect(tokens).toEqual({ accessToken: 'b', refreshToken: 'r', expiresAt: 60_000 })
    expect(new URLSearchParams(requests[0]?.body ?? '').get('refresh_token')).toBe('r')
  })

  it('maps token failures to typed errors', async () => {
    const { fetchImpl } = createFetchMock(
      () => jsonResponse({ error: 'invalid_grant' }, { status: 400 }),
      () => emptyResponse(503),
      () => jsonResponse({ unexpected: true }),
      () => {
        throw new TypeError('offline')
      },
    )
    const tokens = { accessToken: 'a', refreshToken: 'r', expiresAt: 0 }
    await expect(refreshTokens(config, tokens, { fetchImpl })).rejects.toSatisfy((e) =>
      isAppError(e, 'SESSION_EXPIRED'),
    )
    await expect(refreshTokens(config, tokens, { fetchImpl })).rejects.toSatisfy((e) =>
      isAppError(e, 'UPSTREAM'),
    )
    await expect(refreshTokens(config, tokens, { fetchImpl })).rejects.toThrow(
      'Unexpected token response',
    )
    await expect(refreshTokens(config, tokens, { fetchImpl })).rejects.toThrow('Could not reach')
  })

  it('treats tokens as expiring one minute early', () => {
    expect(
      isExpiringSoon({ accessToken: 'a', refreshToken: 'r', expiresAt: 100_000 }, 30_000),
    ).toBe(false)
    expect(
      isExpiringSoon({ accessToken: 'a', refreshToken: 'r', expiresAt: 100_000 }, 50_000),
    ).toBe(true)
  })
})
