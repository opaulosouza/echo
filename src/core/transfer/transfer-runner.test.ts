import { describe, expect, it, vi } from 'vitest'
import { createFakeExecutor, trackUris } from '../../../test/fixtures/fake-executor'
import { allOff, library, playlist } from '../../../test/fixtures/library'
import { AppError } from '../domain/errors'
import { buildTransferPlan } from './transfer-plan'
import type { TransferSelection } from './transfer-plan'
import type { TransferEvent } from './transfer-runner'
import { TransferRunner, formatWait } from './transfer-runner'

const source = library({
  playlists: [
    playlist({ id: 'road', name: 'Road Trip', trackCount: 120, hasCustomCover: true }),
    playlist({ id: 'focus', name: 'Focus', trackCount: 3 }),
    playlist({ id: 'theirs', name: 'Top Hits', ownership: 'followed', trackCount: 50 }),
  ],
  likedTracks: Array.from({ length: 45 }, (_, index) => ({
    uri: `spotify:track:liked${index}`,
    addedAt: new Date(Date.UTC(2024, 0, 45 - index)).toISOString(),
  })),
  savedAlbums: [{ uri: 'spotify:album:1', addedAt: '2024-01-01T00:00:00Z' }],
  followedArtists: [{ uri: 'spotify:artist:1', name: 'Artist' }],
})

const everything: TransferSelection = {
  playlistIds: ['road', 'focus', 'theirs'],
  likedTracks: true,
  savedAlbums: true,
  followedArtists: true,
  skipExistingPlaylists: false,
  copyCovers: true,
}

function setup(selection: TransferSelection = everything) {
  const fake = createFakeExecutor({
    sourceTracks: {
      road: [
        ...trackUris('r', 118),
        { uri: 'spotify:local:x', isLocal: true },
        ...trackUris('s', 1),
      ],
      focus: trackUris('f', 3),
    },
  })
  const events: TransferEvent[] = []
  const sleep = vi.fn(async () => undefined)
  const runner = new TransferRunner({
    executor: fake.executor,
    sleep,
    now: () => 1000,
    onEvent: (event) => events.push(event),
  })
  const plan = buildTransferPlan(source, selection)
  return { ...fake, events, sleep, runner, plan }
}

function logs(events: TransferEvent[]) {
  return events.flatMap((event) => (event.type === 'log' ? [event.message] : []))
}

describe('TransferRunner', () => {
  it('copies playlists in order, follows others and saves the library', async () => {
    const { runner, plan, executor, addedTracks, library: saved, events } = setup()

    const report = await runner.run(plan)

    expect(report.status).toBe('completed')
    expect(report.playlists).toEqual({ created: 2, followed: 1, skipped: [], failed: [] })
    expect(report.tracks).toEqual({ added: 122, failed: 0, localSkipped: 1 })
    expect(report.covers).toEqual({ copied: 1, skipped: 1, failed: 0 })
    expect(report.likedTracks).toEqual({ saved: 45, failed: 0 })
    expect(report.albums).toEqual({ saved: 1, failed: 0 })
    expect(report.artists).toEqual({ saved: 1, failed: 0 })

    expect(executor.createDestinationPlaylist.mock.calls.map(([draft]) => draft.name)).toEqual([
      'Focus',
      'Road Trip',
    ])
    expect(addedTracks['dest-2']).toHaveLength(119)
    expect(addedTracks['dest-2']?.[0]).toBe('spotify:track:r0')
    expect(
      executor.addTracksToDestinationPlaylist.mock.calls.map(([, uris]) => uris.length),
    ).toEqual([3, 100, 19])
    expect(saved[0]).toBe('spotify:playlist:theirs')
    expect(saved[1]).toBe('spotify:track:liked44')
    expect(executor.saveToDestinationLibrary.mock.calls.map(([uris]) => uris.length)).toEqual([
      1, 40, 5, 1, 1,
    ])

    const lastProgress = events.filter((event) => event.type === 'progress').at(-1)
    expect(lastProgress).toMatchObject({ stage: 'done', completedUnits: plan.totalUnits })
    expect(executor.listDestinationPlaylists).not.toHaveBeenCalled()
  })

  it('reports progress per stage with item counts', async () => {
    const { runner, plan, events } = setup()

    await runner.run(plan)

    const progress = events.flatMap((event) => (event.type === 'progress' ? [event] : []))
    const lastOf = (stage: string) => progress.filter((event) => event.stage === stage).at(-1)
    expect([...new Set(progress.map((event) => event.stage))]).toEqual([
      'preparing',
      'playlists',
      'following',
      'liked',
      'albums',
      'artists',
      'done',
    ])
    expect(lastOf('playlists')).toMatchObject({ stageCompleted: 2, stageTotal: 2 })
    expect(lastOf('following')).toMatchObject({ stageCompleted: 1, stageTotal: 1 })
    expect(lastOf('liked')).toMatchObject({ stageCompleted: 45, stageTotal: 45 })
    expect(progress.every((event) => event.completedUnits <= event.totalUnits)).toBe(true)
  })

  it('keeps going when one playlist fails', async () => {
    const { runner, plan, executor } = setup()
    executor.createDestinationPlaylist.mockRejectedValueOnce(
      new AppError('UPSTREAM', 'Spotify is down'),
    )

    const report = await runner.run(plan)

    expect(report.status).toBe('completed_with_errors')
    expect(report.playlists.failed).toEqual([{ name: 'Focus', reason: 'Spotify is down' }])
    expect(report.playlists.created).toBe(1)
    expect(report.likedTracks.saved).toBe(45)
  })

  it('counts a failed batch and continues', async () => {
    const { runner, plan, executor } = setup({ ...allOff, likedTracks: true })
    executor.saveToDestinationLibrary.mockRejectedValueOnce(new AppError('UPSTREAM', 'Bad gateway'))

    const report = await runner.run(plan)

    expect(report.likedTracks).toEqual({ saved: 5, failed: 40 })
    expect(report.status).toBe('completed_with_errors')
  })

  it('reports items refused individually by the destination', async () => {
    const { runner, plan, executor } = setup({
      ...allOff,
      playlistIds: ['theirs'],
      followedArtists: true,
    })
    executor.saveToDestinationLibrary.mockImplementation(async (uris) => ({
      succeeded: [],
      failed: [...uris],
    }))

    const report = await runner.run(plan)

    expect(report.playlists.failed).toEqual([
      { name: 'Top Hits', reason: 'Spotify refused to follow this playlist' },
    ])
    expect(report.artists).toEqual({ saved: 0, failed: 1 })
  })

  it('skips playlists that already exist on the destination', async () => {
    const { runner, executor } = setup()
    executor.listDestinationPlaylists.mockResolvedValueOnce([
      playlist({ id: 'other', name: '  road trip ' }),
      playlist({ id: 'theirs', name: 'Top Hits', ownership: 'followed' }),
      playlist({ id: 'z', name: 'Focus', ownership: 'followed' }),
    ])
    const plan = buildTransferPlan(source, { ...everything, skipExistingPlaylists: true })

    const report = await runner.run(plan)

    expect(report.playlists.skipped).toEqual(['Road Trip', 'Top Hits'])
    expect(report.playlists.created).toBe(1)
    expect(report.playlists.followed).toBe(0)
    expect(executor.getSourcePlaylistTracks).not.toHaveBeenCalledWith(
      'road',
      expect.anything(),
      undefined,
    )
  })

  it('waits and retries on a short rate limit', async () => {
    const { runner, plan, executor, sleep, events } = setup({ ...allOff, likedTracks: true })
    executor.saveToDestinationLibrary.mockRejectedValueOnce(
      new AppError('RATE_LIMITED', 'Too many requests', { retryAfterSeconds: 30 }),
    )

    const report = await runner.run(plan)

    expect(sleep).toHaveBeenCalledWith(30_000, undefined)
    expect(events).toContainEqual({ type: 'waiting', seconds: 30 })
    expect(report.status).toBe('completed')
    expect(report.likedTracks.saved).toBe(45)
  })

  it('uses a default wait when the rate limit has no delay', async () => {
    const { runner, plan, executor, sleep } = setup({ ...allOff, followedArtists: true })
    executor.saveToDestinationLibrary.mockRejectedValueOnce(
      new AppError('RATE_LIMITED', 'Slow down'),
    )

    await runner.run(plan)

    expect(sleep).toHaveBeenCalledWith(5_000, undefined)
  })

  it('gives up after repeated rate limits', async () => {
    const { runner, plan, executor } = setup({ ...allOff, followedArtists: true })
    executor.saveToDestinationLibrary.mockRejectedValue(
      new AppError('RATE_LIMITED', 'Slow down', { retryAfterSeconds: 1 }),
    )

    const report = await runner.run(plan)

    expect(report.status).toBe('failed')
    expect(report.error?.code).toBe('RATE_LIMITED')
  })

  it('stops with a clear message on a long rate limit', async () => {
    const { runner, plan, executor, sleep, events } = setup()
    executor.getSourcePlaylistTracks.mockRejectedValueOnce(
      new AppError('RATE_LIMITED', 'Too many requests', { retryAfterSeconds: 3600 }),
    )

    const report = await runner.run(plan)

    expect(sleep).not.toHaveBeenCalled()
    expect(report.status).toBe('failed')
    expect(report.error).toMatchObject({ code: 'RATE_LIMITED' })
    expect(report.error?.message).toContain('60 minutes')
    expect(report.playlists.created).toBe(0)
    expect(executor.saveToDestinationLibrary).not.toHaveBeenCalled()
    expect(logs(events).at(-1)).toContain('Transfer stopped')
  })

  it('stops on fatal errors such as an expired session', async () => {
    const { runner, plan, executor } = setup()
    executor.createDestinationPlaylist.mockRejectedValueOnce(
      new AppError('SESSION_EXPIRED', 'Reconnect the destination account'),
    )

    const report = await runner.run(plan)

    expect(report.status).toBe('failed')
    expect(report.error).toEqual({
      code: 'SESSION_EXPIRED',
      message: 'Reconnect the destination account',
    })
    expect(report.playlists.failed).toEqual([])
  })

  it('records a cover failure without failing the playlist', async () => {
    const { runner, plan, executor } = setup()
    executor.copyPlaylistCover.mockRejectedValueOnce(new AppError('UPSTREAM', 'Image too large'))

    const report = await runner.run(plan)

    expect(report.covers.failed).toBe(1)
    expect(report.playlists.created).toBe(2)
  })

  it('cancels between steps when the signal is aborted', async () => {
    const controller = new AbortController()
    const fake = createFakeExecutor({ sourceTracks: { focus: trackUris('f', 3) } })
    fake.executor.createDestinationPlaylist.mockImplementationOnce(async () => {
      controller.abort()
      return { id: 'dest-1', uri: 'spotify:playlist:dest-1' }
    })
    const runner = new TransferRunner({ executor: fake.executor, signal: controller.signal })

    const report = await runner.run(buildTransferPlan(source, everything))

    expect(report.status).toBe('cancelled')
    expect(report.error?.code).toBe('ABORTED')
    expect(fake.executor.addTracksToDestinationPlaylist).not.toHaveBeenCalled()
    expect(fake.executor.saveToDestinationLibrary).not.toHaveBeenCalled()
  })

  it('cancels while waiting for a rate limit', async () => {
    const controller = new AbortController()
    const fake = createFakeExecutor()
    fake.executor.saveToDestinationLibrary.mockRejectedValueOnce(
      new AppError('RATE_LIMITED', 'Slow down', { retryAfterSeconds: 60 }),
    )
    const runner = new TransferRunner({
      executor: fake.executor,
      signal: controller.signal,
      sleep: async () => {
        controller.abort()
        throw new AppError('ABORTED', 'Transfer cancelled')
      },
    })

    const report = await runner.run(buildTransferPlan(source, { ...allOff, followedArtists: true }))

    expect(report.status).toBe('cancelled')
  })

  it('treats unexpected errors as a failed transfer', async () => {
    const { runner, plan, executor } = setup({ ...everything, skipExistingPlaylists: true })
    executor.listDestinationPlaylists.mockRejectedValueOnce('weird')

    const report = await runner.run(plan)

    expect(report.status).toBe('failed')
    expect(report.error).toEqual({ code: 'UNKNOWN', message: 'Unexpected error' })
  })
})

describe('formatWait', () => {
  it('formats seconds, minutes and hours', () => {
    expect(formatWait(30)).toBe('30s')
    expect(formatWait(600)).toBe('10 minutes')
    expect(formatWait(86_400)).toBe('24 hours')
  })
})
