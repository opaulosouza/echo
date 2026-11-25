import { describe, expect, it, vi } from 'vitest'
import { createFetchMock, emptyResponse, jsonResponse } from '../../../test/fixtures/fetch-mock'
import { isAppError } from '@/core/domain/errors'
import { SpotifyHttpClient, parseRetryAfter } from './http-client'

function setup(...responses: Parameters<typeof createFetchMock>) {
  const mock = createFetchMock(...responses)
  const sleep = vi.fn(async () => undefined)
  const tokens = {
    getAccessToken: vi.fn(async () => 'token-1'),
    refreshAccessToken: vi.fn(async () => 'token-2'),
  }
  const client = new SpotifyHttpClient({ tokens, fetchImpl: mock.fetchImpl, sleep })
  return { ...mock, sleep, tokens, client }
}

describe('SpotifyHttpClient', () => {
  it('sends authorized requests with query and JSON body', async () => {
    const { client, requests } = setup(() => jsonResponse({ ok: true }))
    await expect(
      client.post('/me/playlists', { query: { limit: 5, skip: undefined }, json: { name: 'x' } }),
    ).resolves.toEqual({ ok: true })
    const [request] = requests
    expect(request?.url.toString()).toBe('https://api.spotify.com/v1/me/playlists?limit=5')
    expect(request?.headers.get('authorization')).toBe('Bearer token-1')
    expect(request?.headers.get('content-type')).toBe('application/json')
    expect(request?.body).toBe('{"name":"x"}')
  })

  it('returns null for empty responses and raw text for non-JSON bodies', async () => {
    const { client } = setup(
      () => emptyResponse(202),
      () => new Response('snapshot', { status: 200 }),
    )
    await expect(
      client.put('/x', { rawBody: 'abc', contentType: 'image/jpeg' }),
    ).resolves.toBeNull()
    await expect(client.get('/y')).resolves.toBe('snapshot')
  })

  it('follows absolute next URLs on the Spotify API only', async () => {
    const { client, requests } = setup(() => jsonResponse({}))
    await client.get('https://api.spotify.com/v1/me/tracks?offset=50&limit=50')
    expect(requests[0]?.url.searchParams.get('offset')).toBe('50')
    await expect(client.get('https://evil.example/v1/me')).rejects.toSatisfy((error) =>
      isAppError(error, 'UPSTREAM'),
    )
  })

  it('retries short 429s internally', async () => {
    const { client, sleep } = setup(
      () => emptyResponse(429, { 'Retry-After': '3' }),
      () => jsonResponse({ done: true }),
    )
    await expect(client.get('/me')).resolves.toEqual({ done: true })
    expect(sleep).toHaveBeenCalledWith(3000)
  })

  it('returns RATE_LIMITED for long 429s', async () => {
    const { client, sleep } = setup(() => emptyResponse(429, { 'Retry-After': '45' }))
    const error = await client.get('/me').catch((caught: unknown) => caught)
    expect(isAppError(error, 'RATE_LIMITED')).toBe(true)
    expect(isAppError(error) && error.retryAfterSeconds).toBe(45)
    expect(sleep).not.toHaveBeenCalled()
  })

  it('gives up after repeated short 429s', async () => {
    const { client } = setup(
      () => emptyResponse(429, { 'Retry-After': '1' }),
      () => emptyResponse(429, { 'Retry-After': '1' }),
      () => emptyResponse(429, { 'Retry-After': '1' }),
    )
    await expect(client.get('/me')).rejects.toSatisfy((error) => isAppError(error, 'RATE_LIMITED'))
  })

  it('backs off on 5xx and network errors', async () => {
    const { client, sleep } = setup(
      () => emptyResponse(503),
      () => {
        throw new TypeError('fetch failed')
      },
      () => jsonResponse({ ok: 1 }),
    )
    await expect(client.get('/me')).resolves.toEqual({ ok: 1 })
    expect(sleep.mock.calls).toEqual([[400], [800]])
  })

  it('returns UPSTREAM after persistent 5xx', async () => {
    const { client } = setup(
      () => emptyResponse(500),
      () => emptyResponse(502),
      () => emptyResponse(500),
    )
    await expect(client.get('/me')).rejects.toSatisfy((error) => isAppError(error, 'UPSTREAM'))
  })

  it('returns UPSTREAM after persistent network errors', async () => {
    const fail = () => {
      throw new TypeError('fetch failed')
    }
    const { client } = setup(fail, fail, fail)
    await expect(client.get('/me')).rejects.toSatisfy((error) => isAppError(error, 'UPSTREAM'))
  })

  it('refreshes the token once on 401', async () => {
    const { client, tokens, requests } = setup(
      () => emptyResponse(401),
      () => jsonResponse({ id: 'me' }),
    )
    await expect(client.get('/me')).resolves.toEqual({ id: 'me' })
    expect(tokens.refreshAccessToken).toHaveBeenCalledTimes(1)
    expect(requests[1]?.headers.get('authorization')).toBe('Bearer token-2')
  })

  it('returns SESSION_EXPIRED when the refreshed token is also rejected', async () => {
    const { client } = setup(
      () => emptyResponse(401),
      () => emptyResponse(401),
    )
    await expect(client.get('/me')).rejects.toSatisfy((error) =>
      isAppError(error, 'SESSION_EXPIRED'),
    )
  })

  it('returns SESSION_EXPIRED when the refresh fails', async () => {
    const { client, tokens } = setup(() => emptyResponse(401))
    tokens.refreshAccessToken.mockRejectedValueOnce(new Error('invalid_grant'))
    await expect(client.get('/me')).rejects.toSatisfy((error) =>
      isAppError(error, 'SESSION_EXPIRED'),
    )
  })

  it('maps 403 to ACCOUNT_NOT_ALLOWED with the User Management hint', async () => {
    const { client } = setup(() => jsonResponse({ error: { message: 'no' } }, { status: 403 }))
    const error = await client.get('/me').catch((caught: unknown) => caught)
    expect(isAppError(error, 'ACCOUNT_NOT_ALLOWED')).toBe(true)
    expect(error instanceof Error && error.message).toContain('User Management')
  })

  it('lets callers override the 403 mapping', async () => {
    const { client } = setup(() => emptyResponse(403))
    await expect(
      client.get('/x', { forbiddenCode: 'UPSTREAM', forbiddenMessage: 'Not yours' }),
    ).rejects.toThrow('Not yours')
  })

  it('maps 400 to VALIDATION with the Spotify message', async () => {
    const { client } = setup(() =>
      jsonResponse({ error: { status: 400, message: 'Invalid uri' } }, { status: 400 }),
    )
    await expect(client.get('/x')).rejects.toThrow('Invalid uri')
  })

  it('maps other errors to UPSTREAM', async () => {
    const { client } = setup(
      () => jsonResponse({ error: 'not_found' }, { status: 404 }),
      () => emptyResponse(410),
    )
    await expect(client.get('/x')).rejects.toThrow('Spotify error 404: not_found')
    await expect(client.get('/y')).rejects.toThrow('Spotify error 410')
  })
})

describe('parseRetryAfter', () => {
  it('reads seconds, HTTP dates and falls back to one second', () => {
    expect(parseRetryAfter('7')).toBe(7)
    expect(parseRetryAfter('1.2')).toBe(2)
    expect(parseRetryAfter(null)).toBe(1)
    expect(parseRetryAfter('soon')).toBe(1)
    const inThirty = new Date(Date.now() + 30_000).toUTCString()
    expect(parseRetryAfter(inThirty)).toBeGreaterThanOrEqual(29)
  })
})
