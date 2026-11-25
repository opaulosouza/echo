import { describe, expect, it, vi } from 'vitest'
import { isAppError } from '@/core/domain/errors'
import { DemoMusicGateway } from './demo-gateway'
import { createRandom, demoPlaylists } from './demo-data'

describe('DemoMusicGateway', () => {
  const source = new DemoMusicGateway('source', { latencyMs: 0 })
  const destination = new DemoMusicGateway('destination', { latencyMs: 0 })

  it('returns the same library on every call', async () => {
    const first = await source.getLibrary()
    const second = await new DemoMusicGateway('source', { latencyMs: 0 }).getLibrary()
    expect(second).toEqual(first)
    expect(first.playlists.length).toBeGreaterThan(5)
    expect(first.likedTracks.length).toBeGreaterThan(100)
    expect(new Set(first.playlists.map((p) => p.ownership))).toEqual(
      new Set(['owned', 'collaborative', 'followed']),
    )
  })

  it('summarises both libraries', async () => {
    await expect(source.getLibrarySummary()).resolves.toEqual({ playlists: 24, likedTracks: 1812 })
    await expect(destination.getLibrarySummary()).resolves.toEqual({ playlists: 1, likedTracks: 0 })
  })

  it('lists liked songs newest first', async () => {
    const { likedTracks } = await source.getLibrary()
    const dates = likedTracks.map((item) => Date.parse(item.addedAt))
    expect([...dates].sort((a, b) => b - a)).toEqual(dates)
  })

  it('pages playlist tracks deterministically, including local files', async () => {
    const playlist = demoPlaylists('source').find((p) => p.name === 'Road trip 2025')
    if (!playlist) throw new Error('missing demo playlist')
    const firstPage = await source.getPlaylistTracks(playlist.id, 0, 100)
    const again = await source.getPlaylistTracks(playlist.id, 0, 100)
    const rest = await source.getPlaylistTracks(playlist.id, 100, 100)
    expect(firstPage).toEqual(again)
    expect(firstPage.nextOffset).toBe(100)
    expect(rest.nextOffset).toBeNull()
    expect(firstPage.items.length + rest.items.length).toBe(playlist.trackCount)
    expect([...firstPage.items, ...rest.items].some((track) => track.isLocal)).toBe(true)
    await expect(source.getPlaylistTracks('unknown', 0, 100)).resolves.toMatchObject({
      items: [],
      total: 0,
    })
  })

  it('has a destination with a playlist that also exists on the source', async () => {
    const names = (await destination.listPlaylists()).map((p) => p.name)
    expect(names).toContain('Gym rotation')
    expect((await destination.getLibrary()).likedTracks).toEqual([])
    expect((await destination.getProfile()).provider).toBe('demo')
  })

  it('simulates writes, failing only unavailable tracks', async () => {
    const created = await destination.createPlaylist({ name: 'x', description: '', isPublic: true })
    expect(created.uri).toBe(`spotify:playlist:${created.id}`)
    await expect(
      destination.addTracksToPlaylist(created.id, [
        'spotify:track:a',
        'spotify:track:unavailable0',
      ]),
    ).resolves.toEqual({ succeeded: ['spotify:track:a'], failed: ['spotify:track:unavailable0'] })
    await expect(destination.saveToLibrary(['spotify:album:a'])).resolves.toEqual({
      succeeded: ['spotify:album:a'],
      failed: [],
    })
    await expect(destination.uploadPlaylistCover()).resolves.toBeUndefined()
  })

  it('serves covers only for playlists with a custom cover', async () => {
    const [withCover, withoutCover] = [
      demoPlaylists('source').find((p) => p.hasCustomCover),
      demoPlaylists('source').find((p) => !p.hasCustomCover),
    ]
    await expect(source.getPlaylistCoverJpeg(withCover?.id ?? '')).resolves.toEqual(
      expect.any(String),
    )
    await expect(source.getPlaylistCoverJpeg(withoutCover?.id ?? '')).resolves.toBeNull()
  })

  it('keeps the source read-only', async () => {
    await expect(source.saveToLibrary(['spotify:track:a'])).rejects.toSatisfy((error) =>
      isAppError(error, 'VALIDATION'),
    )
  })

  it('waits for the simulated latency', async () => {
    const sleep = vi.fn(async () => undefined)
    await new DemoMusicGateway('destination', { latencyMs: 50, sleep }).listPlaylists()
    expect(sleep).toHaveBeenCalledWith(50)
  })

  it('uses a stable pseudo random generator', () => {
    const a = createRandom(42)
    const b = createRandom(42)
    expect([a(), a(), a()]).toEqual([b(), b(), b()])
  })
})
