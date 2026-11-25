import type { PlaylistSummary, SourceLibrary } from '@/core/domain/library'
import { isCopyable } from '@/core/domain/library'
import type { TransferSelection } from '@/core/transfer/transfer-plan'

export type PlaylistFilter = 'all' | 'mine' | 'following'

export interface WizardSelection {
  excludedPlaylistIds: ReadonlySet<string>
  likedTracks: boolean
  savedAlbums: boolean
  followedArtists: boolean
  skipExistingPlaylists: boolean
  copyCovers: boolean
}

export const initialSelection: WizardSelection = {
  excludedPlaylistIds: new Set(),
  likedTracks: true,
  savedAlbums: true,
  followedArtists: true,
  skipExistingPlaylists: true,
  copyCovers: true,
}

export function filterPlaylists(
  playlists: readonly PlaylistSummary[],
  filter: PlaylistFilter,
): PlaylistSummary[] {
  if (filter === 'mine') return playlists.filter(isCopyable)
  if (filter === 'following') return playlists.filter((playlist) => !isCopyable(playlist))
  return [...playlists]
}

export function toTransferSelection(
  library: SourceLibrary,
  selection: WizardSelection,
): TransferSelection {
  return {
    playlistIds: library.playlists
      .filter((playlist) => !selection.excludedPlaylistIds.has(playlist.id))
      .map((playlist) => playlist.id),
    likedTracks: selection.likedTracks && library.likedTracks.length > 0,
    savedAlbums: selection.savedAlbums && library.savedAlbums.length > 0,
    followedArtists: selection.followedArtists && library.followedArtists.length > 0,
    skipExistingPlaylists: selection.skipExistingPlaylists,
    copyCovers: selection.copyCovers,
  }
}

export function countSelected(library: SourceLibrary, selection: WizardSelection) {
  const included = library.playlists.filter(
    (playlist) => !selection.excludedPlaylistIds.has(playlist.id),
  )
  return {
    copy: included.filter(isCopyable).length,
    follow: included.filter((playlist) => !isCopyable(playlist)).length,
  }
}
