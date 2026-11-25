import { describe, expect, it } from 'vitest'
import { createFetchMock, jsonResponse } from '../../../test/fixtures/fetch-mock'
import type { AppError } from '@/core/domain/errors'
import { isAppError } from '@/core/domain/errors'
import { EchoApiClient, toAppError } from './api-client'

const accounts = { spotifyConfigured: false, source: null, destination: null }

describe('EchoApiClient', () => {
  it('calls the routes with JSON bodies and validates responses', async () => {
    const { fetchImpl, requests } = createFetchMock(
      () => jsonResponse(accounts),
      () => jsonResponse({ id: 'p', uri: 'spotify:playlist:p' }, { status: 201 }),
      () => jsonResponse({ succeeded: ['spotify:track:a'], failed: [] }),
      () => jsonResponse({ result: 'copied' }),
      () => jsonResponse({ succeeded: [], failed: ['spotify:album:a'] }),
      () => jsonResponse({ playlists: [] }),
      () => jsonResponse({ items: [], nextOffset: null, total: 0 }),
      () => jsonResponse({ playlists: [], likedTracks: [], savedAlbums: [], followedArtists: [] }),
      () => jsonResponse(accounts),
      () => jsonResponse(accounts),
      () => jsonResponse({ playlists: 3, likedTracks: 9 }),
    )
    const client = new EchoApiClient(fetchImpl)

    await expect(client.connectDemo()).resolves.toEqual(accounts)
    await client.createDestinationPlaylist({ name: 'Mix', description: '', isPublic: true })
    await client.addTracksToDestinationPlaylist('p', ['spotify:track:a'])
    await expect(client.copyPlaylistCover('s', 'p')).resolves.toBe('copied')
    await client.saveToDestinationLibrary(['spotify:album:a'])
    await expect(client.listDestinationPlaylists()).resolves.toEqual([])
    await client.getSourcePlaylistTracks('s', 200)
    await client.getSourceLibrary()
    await client.getAccounts()
    await client.logout('source')
    await expect(client.getLibrarySummary('destination')).resolves.toEqual({
      playlists: 3,
      likedTracks: 9,
    })

    expect(requests.map((r) => `${r.method} ${r.url.pathname}${r.url.search}`)).toEqual([
      'POST /api/auth/demo',
      'POST /api/destination/playlists',
      'POST /api/destination/playlists/p/tracks',
      'PUT /api/destination/playlists/p/cover',
      'PUT /api/destination/library',
      'GET /api/destination/playlists',
      'GET /api/source/playlists/s/tracks?offset=200',
      'GET /api/source/library',
      'GET /api/accounts',
      'POST /api/auth/logout',
      'GET /api/accounts/summary?role=destination',
    ])
    expect(requests[3]?.body).toBe('{"sourcePlaylistId":"s"}')
    expect(requests[9]?.body).toBe('{"role":"source"}')
    expect(client.loginUrl('destination')).toBe('/api/auth/login?role=destination')
  })

  it('rebuilds typed errors from the server', async () => {
    const { fetchImpl } = createFetchMock(() =>
      jsonResponse(
        { error: { code: 'RATE_LIMITED', message: 'Slow down', retryAfterSeconds: 90 } },
        { status: 429 },
      ),
    )
    const error = await new EchoApiClient(fetchImpl).getAccounts().catch((e: unknown) => e)
    expect(isAppError(error, 'RATE_LIMITED')).toBe(true)
    expect((error as AppError).retryAfterSeconds).toBe(90)
  })

  it('reports network failures, cancellations and bad payloads', async () => {
    const offline = () => {
      throw new TypeError('Failed to fetch')
    }
    const { fetchImpl } = createFetchMock(offline, offline, () => jsonResponse({ nope: 1 }))
    const client = new EchoApiClient(fetchImpl)
    await expect(client.getAccounts()).rejects.toThrow('Network error')
    await expect(client.getAccounts(AbortSignal.abort())).rejects.toSatisfy((e) =>
      isAppError(e, 'ABORTED'),
    )
    await expect(client.getAccounts()).rejects.toThrow('Unexpected response')
  })

  it('falls back to a generic error for unknown error bodies', () => {
    expect(toAppError(500, '<html>')).toMatchObject({
      code: 'UPSTREAM',
      message: 'Request failed (500)',
    })
  })
})
