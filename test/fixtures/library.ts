import type { PlaylistSummary, SourceLibrary } from '@/core/domain/library'

export function playlist(overrides: Partial<PlaylistSummary> & { id: string }): PlaylistSummary {
  return {
    uri: `spotify:playlist:${overrides.id}`,
    name: `Playlist ${overrides.id}`,
    description: '',
    isPublic: true,
    ownership: 'owned',
    ownerName: 'Me',
    trackCount: 0,
    imageUrl: null,
    hasCustomCover: false,
    ...overrides,
  }
}

export function library(overrides: Partial<SourceLibrary> = {}): SourceLibrary {
  return {
    playlists: [],
    likedTracks: [],
    savedAlbums: [],
    followedArtists: [],
    ...overrides,
  }
}

export const allOff = {
  playlistIds: [],
  likedTracks: false,
  savedAlbums: false,
  followedArtists: false,
  skipExistingPlaylists: false,
  copyCovers: false,
} as const
