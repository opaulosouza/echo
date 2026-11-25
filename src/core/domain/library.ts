export type AccountRole = 'source' | 'destination'

export type Provider = 'spotify' | 'demo'

export interface AccountProfile {
  id: string
  accountId: string
  displayName: string
  imageUrl: string | null
  provider: Provider
}

export type PlaylistOwnership = 'owned' | 'collaborative' | 'followed'

export interface PlaylistSummary {
  id: string
  uri: string
  name: string
  description: string
  isPublic: boolean
  ownership: PlaylistOwnership
  ownerName: string
  trackCount: number
  imageUrl: string | null
  hasCustomCover: boolean
}

export interface PlaylistTrack {
  uri: string
  isLocal: boolean
}

export interface SavedItem {
  uri: string
  addedAt: string
}

export interface FollowedArtist {
  uri: string
  name: string
}

export interface SourceLibrary {
  playlists: PlaylistSummary[]
  likedTracks: SavedItem[]
  savedAlbums: SavedItem[]
  followedArtists: FollowedArtist[]
}

export interface LibrarySummary {
  playlists: number
  likedTracks: number
}

export interface Page<T> {
  items: T[]
  nextOffset: number | null
  total: number
}

export interface PlaylistDraft {
  name: string
  description: string
  isPublic: boolean
}

export interface CreatedPlaylist {
  id: string
  uri: string
}

export interface BatchResult {
  succeeded: string[]
  failed: string[]
}

export type CoverCopyResult = 'copied' | 'skipped'

export function isCopyable(playlist: PlaylistSummary): boolean {
  return playlist.ownership !== 'followed'
}
