import { describe, expect, it } from 'vitest'
import {
  mapArtist,
  mapCreatedPlaylist,
  mapPlaylist,
  mapPlaylistItem,
  mapProfile,
  mapSavedAlbum,
  mapSavedTrack,
  parsePaging,
} from './mappers'

const basePlaylist = {
  id: 'p1',
  uri: 'spotify:playlist:p1',
  name: 'Mix',
  description: null,
  public: null,
  collaborative: false,
  owner: { id: 'me', display_name: 'Me' },
  images: [{ url: 'https://i.scdn.co/image/abc', height: 640, width: 640 }],
}

describe('mapProfile', () => {
  it('prefers account_id and falls back to id', () => {
    expect(
      mapProfile({ id: 'u1', display_name: 'Ana', images: [{ url: 'img' }], account_id: 'acc' }),
    ).toEqual({
      id: 'u1',
      accountId: 'acc',
      displayName: 'Ana',
      imageUrl: 'img',
      provider: 'spotify',
    })
    expect(mapProfile({ id: 'u2', display_name: null })).toMatchObject({
      accountId: 'u2',
      displayName: 'u2',
      imageUrl: null,
    })
  })

  it('rejects malformed profiles', () => {
    expect(() => mapProfile({})).toThrow('Unexpected profile response')
  })
})

describe('mapPlaylist', () => {
  it('reads the new items.total field', () => {
    expect(mapPlaylist({ ...basePlaylist, items: { total: 12 } }, 'me')).toMatchObject({
      trackCount: 12,
      ownership: 'owned',
      isPublic: false,
      description: '',
      hasCustomCover: true,
    })
  })

  it('still accepts the legacy tracks.total field', () => {
    expect(mapPlaylist({ ...basePlaylist, tracks: { total: 7 } }, 'me')?.trackCount).toBe(7)
  })

  it('classifies collaborative and followed playlists', () => {
    expect(
      mapPlaylist({ ...basePlaylist, collaborative: true, owner: { id: 'x' } }, 'me')?.ownership,
    ).toBe('collaborative')
    expect(mapPlaylist({ ...basePlaylist, owner: { id: 'spotify' } }, 'me')).toMatchObject({
      ownership: 'followed',
      ownerName: 'spotify',
    })
  })

  it('treats mosaic covers as not custom', () => {
    const mosaic = mapPlaylist(
      { ...basePlaylist, images: [{ url: 'https://mosaic.scdn.co/640/abc' }] },
      'me',
    )
    expect(mosaic?.hasCustomCover).toBe(false)
    expect(mapPlaylist({ ...basePlaylist, images: null }, 'me')?.hasCustomCover).toBe(false)
  })

  it('drops malformed playlists', () => {
    expect(mapPlaylist({ id: 1 }, 'me')).toBeNull()
  })
})

describe('mapPlaylistItem', () => {
  it('reads the new item field and the legacy track field', () => {
    expect(mapPlaylistItem({ is_local: false, item: { uri: 'spotify:track:a' } })).toEqual({
      uri: 'spotify:track:a',
      isLocal: false,
    })
    expect(mapPlaylistItem({ track: { uri: 'spotify:episode:b' } })).toEqual({
      uri: 'spotify:episode:b',
      isLocal: false,
    })
  })

  it('flags local files', () => {
    expect(
      mapPlaylistItem({ is_local: true, item: { uri: 'spotify:local:a:b:c:1' } })?.isLocal,
    ).toBe(true)
    expect(mapPlaylistItem({ item: { uri: 'spotify:local:a:b:c:1' } })?.isLocal).toBe(true)
  })

  it('skips unavailable items', () => {
    expect(mapPlaylistItem({ is_local: false, item: null, track: null })).toBeNull()
    expect(mapPlaylistItem('nope')).toBeNull()
  })
})

describe('library mappers', () => {
  it('maps saved tracks, albums and artists', () => {
    expect(mapSavedTrack({ added_at: '2024', track: { uri: 'spotify:track:t' } })).toEqual({
      uri: 'spotify:track:t',
      addedAt: '2024',
    })
    expect(mapSavedTrack({ added_at: '2024', item: { uri: 'spotify:track:i' } })?.uri).toBe(
      'spotify:track:i',
    )
    expect(mapSavedTrack({ added_at: '2024', track: { uri: 'spotify:local:x' } })).toBeNull()
    expect(mapSavedTrack({ added_at: '2024', track: null })).toBeNull()
    expect(mapSavedAlbum({ added_at: '2023', album: { uri: 'spotify:album:a' } })).toEqual({
      uri: 'spotify:album:a',
      addedAt: '2023',
    })
    expect(mapSavedAlbum({ added_at: '2023' })).toBeNull()
    expect(mapArtist({ uri: 'spotify:artist:a', name: 'A', genres: [] })).toEqual({
      uri: 'spotify:artist:a',
      name: 'A',
    })
    expect(mapArtist({ name: 'A' })).toBeNull()
  })

  it('parses paging objects and created playlists', () => {
    expect(parsePaging({ items: [], next: null, total: 0 })).toMatchObject({ items: [] })
    expect(() => parsePaging({})).toThrow('Unexpected list response')
    expect(mapCreatedPlaylist({ id: 'n', uri: 'spotify:playlist:n', name: 'x' })).toEqual({
      id: 'n',
      uri: 'spotify:playlist:n',
    })
  })
})
