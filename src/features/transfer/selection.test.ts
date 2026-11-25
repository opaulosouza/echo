import { describe, expect, it } from 'vitest'
import { library, playlist } from '../../../test/fixtures/library'
import { coverColor, coverLetter } from './cover-art'
import { formatNumber, plural } from './format'
import { countSelected, filterPlaylists, initialSelection, toTransferSelection } from './selection'

const source = library({
  playlists: [
    playlist({ id: 'a' }),
    playlist({ id: 'b', ownership: 'collaborative' }),
    playlist({ id: 'c', ownership: 'followed' }),
  ],
  likedTracks: [{ uri: 'spotify:track:1', addedAt: '2024' }],
})

describe('selection helpers', () => {
  it('filters playlists by ownership', () => {
    expect(filterPlaylists(source.playlists, 'all').map((p) => p.id)).toEqual(['a', 'b', 'c'])
    expect(filterPlaylists(source.playlists, 'mine').map((p) => p.id)).toEqual(['a', 'b'])
    expect(filterPlaylists(source.playlists, 'following').map((p) => p.id)).toEqual(['c'])
  })

  it('turns the wizard selection into a transfer selection', () => {
    const selection = { ...initialSelection, excludedPlaylistIds: new Set(['b']) }
    expect(toTransferSelection(source, selection)).toEqual({
      playlistIds: ['a', 'c'],
      likedTracks: true,
      savedAlbums: false,
      followedArtists: false,
      skipExistingPlaylists: true,
      copyCovers: true,
    })
    expect(countSelected(source, selection)).toEqual({ copy: 1, follow: 1 })
  })
})

describe('display helpers', () => {
  it('picks a stable cover color and a readable letter', () => {
    expect(coverColor('abc')).toBe(coverColor('abc'))
    expect(coverColor('abc')).toMatch(/^#[0-9A-F]{6}$/)
    expect(coverLetter('  ¡hola')).toBe('H')
    expect(coverLetter('***')).toBe('♪')
  })

  it('formats numbers and plurals', () => {
    expect(formatNumber(1812)).toBe('1,812')
    expect(plural(1, 'playlist')).toBe('1 playlist')
    expect(plural(24, 'playlist')).toBe('24 playlists')
  })
})
