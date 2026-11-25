import type { PlaylistDraft, PlaylistSummary, SavedItem, SourceLibrary } from '../domain/library'
import { isCopyable } from '../domain/library'
import { decodeHtmlEntities, truncate } from '../utils/text'
import { PLAYLIST_DESCRIPTION_MAX_LENGTH } from './limits'

export interface TransferSelection {
  playlistIds: readonly string[]
  likedTracks: boolean
  savedAlbums: boolean
  followedArtists: boolean
  skipExistingPlaylists: boolean
  copyCovers: boolean
}

export interface TransferPlan {
  playlistsToCopy: PlaylistSummary[]
  playlistsToFollow: PlaylistSummary[]
  likedTrackUris: string[]
  albumUris: string[]
  artistUris: string[]
  skipExistingPlaylists: boolean
  copyCovers: boolean
  totalUnits: number
}

export function oldestFirst(items: readonly SavedItem[]): string[] {
  return items
    .map((item, index) => ({ item, index }))
    .sort((a, b) => {
      const byDate = Date.parse(a.item.addedAt) - Date.parse(b.item.addedAt)
      return byDate !== 0 && Number.isFinite(byDate) ? byDate : b.index - a.index
    })
    .map(({ item }) => item.uri)
}

export function playlistUnits(playlist: PlaylistSummary): number {
  return isCopyable(playlist) ? 1 + playlist.trackCount : 1
}

export function buildTransferPlan(
  library: SourceLibrary,
  selection: TransferSelection,
): TransferPlan {
  const selectedIds = new Set(selection.playlistIds)
  const selectedPlaylists = library.playlists.filter((playlist) => selectedIds.has(playlist.id))
  const inCreationOrder = [...selectedPlaylists].reverse()

  const playlistsToCopy = inCreationOrder.filter(isCopyable)
  const playlistsToFollow = inCreationOrder.filter((playlist) => !isCopyable(playlist))
  const likedTrackUris = selection.likedTracks ? oldestFirst(library.likedTracks) : []
  const albumUris = selection.savedAlbums ? oldestFirst(library.savedAlbums) : []
  const artistUris = selection.followedArtists
    ? library.followedArtists.map((artist) => artist.uri)
    : []

  const totalUnits =
    selectedPlaylists.reduce((sum, playlist) => sum + playlistUnits(playlist), 0) +
    likedTrackUris.length +
    albumUris.length +
    artistUris.length

  return {
    playlistsToCopy,
    playlistsToFollow,
    likedTrackUris,
    albumUris,
    artistUris,
    skipExistingPlaylists: selection.skipExistingPlaylists,
    copyCovers: selection.copyCovers,
    totalUnits,
  }
}

export function toPlaylistDraft(playlist: PlaylistSummary): PlaylistDraft {
  const description = decodeHtmlEntities(playlist.description).replace(/\s+/g, ' ').trim()
  return {
    name: decodeHtmlEntities(playlist.name),
    description: truncate(description, PLAYLIST_DESCRIPTION_MAX_LENGTH),
    isPublic: playlist.isPublic,
  }
}
