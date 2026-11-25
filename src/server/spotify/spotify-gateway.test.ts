import { describe, expect, it, vi } from 'vitest'
import type { Responder } from '../../../test/fixtures/fetch-mock'
import { createFetchMock, emptyResponse, jsonResponse } from '../../../test/fixtures/fetch-mock'
import { isAppError } from '@/core/domain/errors'
import { SpotifyHttpClient } from './http-client'
import {
  ARTIST_FOLLOW_UNSUPPORTED_MESSAGE,
  SpotifyMusicGateway,
  isAllowedImageUrl,
} from './spotify-gateway'

function setup(responders: Responder[], imageResponders: Responder[] = []) {
  const api = createFetchMock(...responders)
  const images = createFetchMock(...imageResponders)
  const client = new SpotifyHttpClient({
    tokens: { getAccessToken: async () => 't', refreshAccessToken: async () => 't' },
    fetchImpl: api.fetchImpl,
    sleep: vi.fn(async () => undefined),
  })
  const gateway = new SpotifyMusicGateway({
    client,
    currentUserId: 'me',
    fetchImpl: images.fetchImpl,
  })
  return { gateway, requests: api.requests, pending: api.pending, imageRequests: images.requests }
}

const page = (items: unknown[], next: string | null, total = items.length) =>
  jsonResponse({ items, next, total })

const invalidUri = () =>
  jsonResponse({ error: { status: 400, message: 'Invalid uri' } }, { status: 400 })

describe('SpotifyMusicGateway reads', () => {
  it('loads the whole library following pagination and cursors', async () => {
    const playlist = (id: string, owner: string) => ({
      id,
      uri: `spotify:playlist:${id}`,
      name: id,
      owner: { id: owner },
      items: { total: 3 },
    })
    const { gateway, requests } = setup([
      ({ url }) => {
        expect(url.pathname).toBe('/v1/me/playlists')
        expect(url.searchParams.get('limit')).toBe('50')
        return page(
          [playlist('a', 'me')],
          'https://api.spotify.com/v1/me/playlists?offset=50&limit=50',
        )
      },
      ({ url }) => {
        expect(url.pathname).toBe('/v1/me/tracks')
        return page([{ added_at: '2024', track: { uri: 'spotify:track:1' } }], null)
      },
      () => page([{ added_at: '2023', album: { uri: 'spotify:album:1' } }], null),
      ({ url }) => {
        expect(url.searchParams.get('type')).toBe('artist')
        return jsonResponse({
          artists: {
            items: [{ uri: 'spotify:artist:1', name: 'One' }],
            next: 'n',
            cursors: { after: 'c1' },
          },
        })
      },
      ({ url }) => {
        expect(url.searchParams.get('offset')).toBe('50')
        return page([playlist('b', 'other')], null)
      },
      ({ url }) => {
        expect(url.searchParams.get('after')).toBe('c1')
        return jsonResponse({
          artists: { items: [{ uri: 'spotify:artist:2', name: 'Two' }], next: null, cursors: null },
        })
      },
    ])

    const library = await gateway.getLibrary()

    expect(library.playlists.map((p) => [p.id, p.ownership])).toEqual([
      ['a', 'owned'],
      ['b', 'followed'],
    ])
    expect(library.likedTracks).toEqual([{ uri: 'spotify:track:1', addedAt: '2024' }])
    expect(library.savedAlbums).toEqual([{ uri: 'spotify:album:1', addedAt: '2023' }])
    expect(library.followedArtists.map((a) => a.name)).toEqual(['One', 'Two'])
    expect(requests).toHaveLength(6)
  })

  it('rejects malformed followed artists responses', async () => {
    const { gateway } = setup([
      () => page([], null),
      () => page([], null),
      () => page([], null),
      () => jsonResponse({ nope: true }),
    ])
    await expect(gateway.getLibrary()).rejects.toThrow('Unexpected followed artists response')
  })

  it('reads playlist items in pages of 50 up to the requested limit', async () => {
    const items = (start: number, count: number) =>
      Array.from({ length: count }, (_, index) => ({
        is_local: false,
        item: { uri: `spotify:track:${start + index}` },
      }))
    const { gateway, requests } = setup([
      () => page(items(0, 50), 'next', 130),
      () =>
        page([...items(50, 49), { is_local: true, item: { uri: 'spotify:local:x' } }], 'next', 130),
    ])

    const result = await gateway.getPlaylistTracks('p1', 0, 100)

    expect(result.items).toHaveLength(100)
    expect(result.items.at(-1)).toEqual({ uri: 'spotify:local:x', isLocal: true })
    expect(result.nextOffset).toBe(100)
    expect(result.total).toBe(130)
    expect(requests[0]?.url.pathname).toBe('/v1/playlists/p1/items')
    expect(requests[1]?.url.searchParams.get('offset')).toBe('50')
  })

  it('stops reading playlist items when Spotify has no next page', async () => {
    const { gateway, requests } = setup([
      () => page([{ track: { uri: 'spotify:track:1' } }, { item: null }], null, 2),
    ])
    const result = await gateway.getPlaylistTracks('p1', 0, 200)
    expect(result).toEqual({
      items: [{ uri: 'spotify:track:1', isLocal: false }],
      nextOffset: null,
      total: 2,
    })
    expect(requests[0]?.url.searchParams.get('limit')).toBe('50')
  })

  it('reports forbidden playlist items as a non-fatal error', async () => {
    const { gateway } = setup([() => emptyResponse(403)])
    await expect(gateway.getPlaylistTracks('p1', 0, 50)).rejects.toSatisfy(
      (error) => isAppError(error, 'UPSTREAM') && error.message.includes('own or collaborate'),
    )
  })

  it('reads library totals with two tiny requests', async () => {
    const { gateway, requests } = setup([
      () => page([{}], 'next', 142),
      () => page([{}], 'next', 1812),
    ])
    await expect(gateway.getLibrarySummary()).resolves.toEqual({
      playlists: 142,
      likedTracks: 1812,
    })
    expect(requests.map((r) => r.url.searchParams.get('limit'))).toEqual(['1', '1'])
  })

  it('reads the profile', async () => {
    const { gateway } = setup([() => jsonResponse({ id: 'me', display_name: 'Me' })])
    await expect(gateway.getProfile()).resolves.toMatchObject({ id: 'me', displayName: 'Me' })
  })
})

describe('SpotifyMusicGateway covers', () => {
  it('downloads custom JPEG covers as base64', async () => {
    const { gateway, imageRequests } = setup(
      [() => jsonResponse([{ url: 'https://i.scdn.co/image/abc', width: 640, height: 640 }])],
      [
        () =>
          new Response(new Uint8Array([1, 2, 3]), { headers: { 'Content-Type': 'image/jpeg' } }),
      ],
    )
    await expect(gateway.getPlaylistCoverJpeg('p1')).resolves.toBe('AQID')
    expect(imageRequests[0]?.url.hostname).toBe('i.scdn.co')
  })

  it('skips mosaic, foreign, missing, non-JPEG and oversized covers', async () => {
    const big = new Uint8Array(200 * 1024)
    const { gateway } = setup(
      [
        () => jsonResponse([{ url: 'https://mosaic.scdn.co/640/a' }]),
        () => jsonResponse([{ url: 'https://evil.example/a.jpg' }]),
        () => jsonResponse([]),
        () => jsonResponse([{ url: 'https://i.scdn.co/image/png' }]),
        () => jsonResponse([{ url: 'https://i.scdn.co/image/big' }]),
      ],
      [
        () => new Response('x', { headers: { 'Content-Type': 'image/png' } }),
        () => new Response(big, { headers: { 'Content-Type': 'image/jpeg' } }),
      ],
    )
    for (let attempt = 0; attempt < 5; attempt += 1) {
      await expect(gateway.getPlaylistCoverJpeg('p1')).resolves.toBeNull()
    }
  })

  it('uploads covers as raw JPEG base64', async () => {
    const { gateway, requests } = setup([() => emptyResponse(202)])
    await gateway.uploadPlaylistCover('p1', 'AQID')
    expect(requests[0]).toMatchObject({ method: 'PUT', body: 'AQID' })
    expect(requests[0]?.headers.get('content-type')).toBe('image/jpeg')
  })

  it('only allows Spotify image hosts', () => {
    expect(isAllowedImageUrl('https://image-cdn-ak.spotifycdn.com/x')).toBe(true)
    expect(isAllowedImageUrl('http://i.scdn.co/x')).toBe(false)
    expect(isAllowedImageUrl('not a url')).toBe(false)
  })
})

describe('SpotifyMusicGateway writes', () => {
  it('creates playlists through POST /me/playlists', async () => {
    const { gateway, requests } = setup([
      () => jsonResponse({ id: 'n1', uri: 'spotify:playlist:n1' }, { status: 201 }),
      () => jsonResponse({ id: 'n2', uri: 'spotify:playlist:n2' }, { status: 201 }),
    ])
    await gateway.createPlaylist({ name: 'Mix', description: 'Hi', isPublic: false })
    await gateway.createPlaylist({ name: 'Bare', description: '', isPublic: true })
    expect(requests[0]?.url.pathname).toBe('/v1/me/playlists')
    expect(JSON.parse(requests[0]?.body ?? '')).toEqual({
      name: 'Mix',
      public: false,
      description: 'Hi',
    })
    expect(JSON.parse(requests[1]?.body ?? '')).toEqual({ name: 'Bare', public: true })
  })

  it('adds playlist items in batches of 100', async () => {
    const uris = Array.from({ length: 150 }, (_, index) => `spotify:track:${index}`)
    const { gateway, requests } = setup([
      () => jsonResponse({ snapshot_id: 's' }),
      () => jsonResponse({ snapshot_id: 's' }),
    ])
    const result = await gateway.addTracksToPlaylist('p1', uris)
    expect(result.succeeded).toHaveLength(150)
    expect(requests.map((request) => JSON.parse(request.body ?? '').uris.length)).toEqual([100, 50])
    expect(requests[0]?.url.pathname).toBe('/v1/playlists/p1/items')
  })

  it('falls back to one item at a time when a batch returns 400', async () => {
    const { gateway, requests } = setup([
      invalidUri,
      () => jsonResponse({}),
      invalidUri,
      () => jsonResponse({}),
    ])
    const result = await gateway.addTracksToPlaylist('p1', [
      'spotify:track:a',
      'spotify:track:bad',
      'spotify:track:c',
    ])
    expect(result).toEqual({
      succeeded: ['spotify:track:a', 'spotify:track:c'],
      failed: ['spotify:track:bad'],
    })
    expect(requests).toHaveLength(4)
  })

  it('propagates non-validation errors during the item fallback', async () => {
    const { gateway } = setup([invalidUri, () => emptyResponse(403)])
    await expect(
      gateway.addTracksToPlaylist('p1', ['spotify:track:a', 'spotify:track:b']),
    ).rejects.toSatisfy((error) => isAppError(error, 'UPSTREAM'))
  })

  it('saves to the library with PUT /me/library in batches of 40', async () => {
    const uris = Array.from({ length: 45 }, (_, index) => `spotify:track:${index}`)
    const { gateway, requests } = setup([() => emptyResponse(200), () => emptyResponse(200)])
    const result = await gateway.saveToLibrary(uris)
    expect(result.succeeded).toHaveLength(45)
    expect(requests.map((request) => request.url.pathname)).toEqual([
      '/v1/me/library',
      '/v1/me/library',
    ])
    expect(requests[0]?.url.searchParams.get('uris')?.split(',')).toHaveLength(40)
    expect(requests.every((request) => request.method === 'PUT')).toBe(true)
  })

  it('follows artists through /me/library when Spotify accepts them', async () => {
    const { gateway, requests } = setup([() => emptyResponse(200)])
    const result = await gateway.saveToLibrary(['spotify:artist:a1'])
    expect(result.succeeded).toEqual(['spotify:artist:a1'])
    expect(requests[0]?.url.pathname).toBe('/v1/me/library')
  })

  it('falls back to the legacy follow endpoint when artists are rejected', async () => {
    const { gateway, requests } = setup([invalidUri, () => emptyResponse(204)])
    const result = await gateway.saveToLibrary(['spotify:artist:a1', 'spotify:artist:a2'])
    expect(result.succeeded).toEqual(['spotify:artist:a1', 'spotify:artist:a2'])
    expect(requests[1]?.url.pathname).toBe('/v1/me/following')
    expect(requests[1]?.url.searchParams.get('type')).toBe('artist')
    expect(requests[1]?.url.searchParams.get('ids')).toBe('a1,a2')
  })

  it('explains when neither artist endpoint works', async () => {
    const { gateway } = setup([invalidUri, () => jsonResponse({ error: 'gone' }, { status: 404 })])
    await expect(gateway.saveToLibrary(['spotify:artist:a1'])).rejects.toThrow(
      ARTIST_FOLLOW_UNSUPPORTED_MESSAGE,
    )
  })

  it('keeps fatal errors from the legacy follow endpoint', async () => {
    const { gateway } = setup([invalidUri, () => emptyResponse(401), () => emptyResponse(401)])
    await expect(gateway.saveToLibrary(['spotify:artist:a1'])).rejects.toSatisfy((error) =>
      isAppError(error, 'SESSION_EXPIRED'),
    )
  })

  it('propagates non-validation errors when following artists', async () => {
    const { gateway } = setup([() => emptyResponse(429, { 'Retry-After': '60' })])
    await expect(gateway.saveToLibrary(['spotify:artist:a1'])).rejects.toSatisfy((error) =>
      isAppError(error, 'RATE_LIMITED'),
    )
  })
})
