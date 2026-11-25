import type {
  BatchResult,
  CoverCopyResult,
  CreatedPlaylist,
  Page,
  PlaylistDraft,
  PlaylistSummary,
  PlaylistTrack,
} from '../domain/library'

export interface TransferExecutor {
  listDestinationPlaylists(signal?: AbortSignal): Promise<PlaylistSummary[]>
  getSourcePlaylistTracks(
    playlistId: string,
    offset: number,
    signal?: AbortSignal,
  ): Promise<Page<PlaylistTrack>>
  createDestinationPlaylist(draft: PlaylistDraft, signal?: AbortSignal): Promise<CreatedPlaylist>
  addTracksToDestinationPlaylist(
    playlistId: string,
    uris: readonly string[],
    signal?: AbortSignal,
  ): Promise<BatchResult>
  copyPlaylistCover(
    sourcePlaylistId: string,
    destinationPlaylistId: string,
    signal?: AbortSignal,
  ): Promise<CoverCopyResult>
  saveToDestinationLibrary(uris: readonly string[], signal?: AbortSignal): Promise<BatchResult>
}
