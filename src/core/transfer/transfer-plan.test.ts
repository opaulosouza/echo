import { describe, expect, it } from 'vitest'
import { allOff, library, playlist } from '../../../test/fixtures/library'
import { buildTransferPlan, oldestFirst, toPlaylistDraft } from './transfer-plan'

describe('buildTransferPlan', () => {
  const source = library({
    playlists: [
      playlist({ id: 'a', trackCount: 10 }),
      playlist({ id: 'b', ownership: 'followed', trackCount: 99 }),
      playlist({ id: 'c', ownership: 'collaborative', trackCount: 5 }),
      playlist({ id: 'd', trackCount: 1 }),
    ],
    likedTracks: [
      { uri: 'spotify:track:new', addedAt: '2024-03-01T00:00:00Z' },
      { uri: 'spotify:track:mid', addedAt: '2023-03-01T00:00:00Z' },
      { uri: 'spotify:track:old', addedAt: '2020-03-01T00:00:00Z' },
    ],
    savedAlbums: [
      { uri: 'spotify:album:new', addedAt: '2024-01-01T00:00:00Z' },
      { uri: 'spotify:album:old', addedAt: '2019-01-01T00:00:00Z' },
    ],
    followedArtists: [{ uri: 'spotify:artist:1', name: 'One' }],
  })

  it('separates playlists to copy from playlists to follow', () => {
    const plan = buildTransferPlan(source, { ...allOff, playlistIds: ['a', 'b', 'c'] })
    expect(plan.playlistsToCopy.map((p) => p.id)).toEqual(['c', 'a'])
    expect(plan.playlistsToFollow.map((p) => p.id)).toEqual(['b'])
  })

  it('creates playlists in reverse so the destination list keeps the source order', () => {
    const plan = buildTransferPlan(source, { ...allOff, playlistIds: ['d', 'a'] })
    expect(plan.playlistsToCopy.map((p) => p.id)).toEqual(['d', 'a'])
  })

  it('orders liked songs and albums from oldest to newest', () => {
    const plan = buildTransferPlan(source, { ...allOff, likedTracks: true, savedAlbums: true })
    expect(plan.likedTrackUris).toEqual([
      'spotify:track:old',
      'spotify:track:mid',
      'spotify:track:new',
    ])
    expect(plan.albumUris).toEqual(['spotify:album:old', 'spotify:album:new'])
  })

  it('leaves out unselected sections', () => {
    const plan = buildTransferPlan(source, allOff)
    expect(plan.playlistsToCopy).toEqual([])
    expect(plan.likedTrackUris).toEqual([])
    expect(plan.albumUris).toEqual([])
    expect(plan.artistUris).toEqual([])
    expect(plan.totalUnits).toBe(0)
  })

  it('counts one unit per playlist creation, track, follow and saved item', () => {
    const plan = buildTransferPlan(source, {
      ...allOff,
      playlistIds: ['a', 'b'],
      likedTracks: true,
      savedAlbums: true,
      followedArtists: true,
    })
    expect(plan.totalUnits).toBe(1 + 10 + 1 + 3 + 2 + 1)
  })

  it('carries the options through', () => {
    const plan = buildTransferPlan(source, {
      ...allOff,
      skipExistingPlaylists: true,
      copyCovers: true,
    })
    expect(plan.skipExistingPlaylists).toBe(true)
    expect(plan.copyCovers).toBe(true)
  })
})

describe('oldestFirst', () => {
  it('reverses the source order when dates tie or are invalid', () => {
    expect(
      oldestFirst([
        { uri: 'b', addedAt: 'invalid' },
        { uri: 'a', addedAt: 'invalid' },
      ]),
    ).toEqual(['a', 'b'])
  })
})

describe('toPlaylistDraft', () => {
  it('decodes entities, flattens whitespace and caps the description at 300 characters', () => {
    const draft = toPlaylistDraft(
      playlist({
        id: 'x',
        name: 'Rock &amp; Roll',
        description: `Best of&#x27;\n${'a'.repeat(400)}`,
        isPublic: false,
      }),
    )
    expect(draft.name).toBe('Rock & Roll')
    expect(draft.description.startsWith("Best of' a")).toBe(true)
    expect(Array.from(draft.description)).toHaveLength(300)
    expect(draft.isPublic).toBe(false)
  })
})
