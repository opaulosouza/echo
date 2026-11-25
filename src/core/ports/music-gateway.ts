import type {
  AccountProfile,
  BatchResult,
  CreatedPlaylist,
  LibrarySummary,
  Page,
  PlaylistDraft,
  PlaylistSummary,
  PlaylistTrack,
  SourceLibrary,
} from '../domain/library'

export interface MusicGateway {
  getProfile(): Promise<AccountProfile>
  getLibrary(): Promise<SourceLibrary>
  getLibrarySummary(): Promise<LibrarySummary>
  listPlaylists(): Promise<PlaylistSummary[]>
  getPlaylistTracks(playlistId: string, offset: number, limit: number): Promise<Page<PlaylistTrack>>
  getPlaylistCoverJpeg(playlistId: string): Promise<string | null>
  createPlaylist(draft: PlaylistDraft): Promise<CreatedPlaylist>
  addTracksToPlaylist(playlistId: string, uris: readonly string[]): Promise<BatchResult>
  uploadPlaylistCover(playlistId: string, jpegBase64: string): Promise<void>
  saveToLibrary(uris: readonly string[]): Promise<BatchResult>
}
