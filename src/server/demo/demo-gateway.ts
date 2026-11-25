import 'server-only'
import { AppError } from '@/core/domain/errors'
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
} from '@/core/domain/library'
import type { MusicGateway } from '@/core/ports/music-gateway'
import type { Sleep } from '@/core/utils/sleep'
import { sleep as defaultSleep } from '@/core/utils/sleep'
import type { DemoAccountKind } from './demo-data'
import {
  DEMO_UNAVAILABLE_MARKER,
  demoPlaylistTracks,
  demoPlaylists,
  demoProfiles,
  demoSourceLibrary,
  hashString,
} from './demo-data'

export const DEMO_COVER_JPEG_BASE64 =
  '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AKp//2Q=='

export interface DemoGatewayOptions {
  latencyMs?: number
  sleep?: Sleep
}

export class DemoMusicGateway implements MusicGateway {
  private readonly kind: DemoAccountKind
  private readonly latencyMs: number
  private readonly sleep: Sleep

  constructor(kind: DemoAccountKind, options: DemoGatewayOptions = {}) {
    this.kind = kind
    this.latencyMs = options.latencyMs ?? 120
    this.sleep = options.sleep ?? defaultSleep
  }

  async getProfile(): Promise<AccountProfile> {
    return demoProfiles[this.kind]
  }

  async getLibrary(): Promise<SourceLibrary> {
    await this.simulateLatency(3)
    if (this.kind === 'destination') {
      return {
        playlists: demoPlaylists('destination'),
        likedTracks: [],
        savedAlbums: [],
        followedArtists: [],
      }
    }
    return demoSourceLibrary()
  }

  async getLibrarySummary(): Promise<LibrarySummary> {
    await this.simulateLatency()
    if (this.kind === 'destination') {
      return { playlists: demoPlaylists('destination').length, likedTracks: 0 }
    }
    const library = demoSourceLibrary()
    return { playlists: library.playlists.length, likedTracks: library.likedTracks.length }
  }

  async listPlaylists(): Promise<PlaylistSummary[]> {
    await this.simulateLatency()
    return demoPlaylists(this.kind)
  }

  async getPlaylistTracks(
    playlistId: string,
    offset: number,
    limit: number,
  ): Promise<Page<PlaylistTrack>> {
    await this.simulateLatency()
    const tracks = this.kind === 'source' ? demoPlaylistTracks(playlistId) : []
    const items = tracks.slice(offset, offset + limit)
    const nextOffset = offset + limit < tracks.length ? offset + limit : null
    return { items, nextOffset, total: tracks.length }
  }

  async getPlaylistCoverJpeg(playlistId: string): Promise<string | null> {
    await this.simulateLatency()
    const playlist = demoPlaylists(this.kind).find((candidate) => candidate.id === playlistId)
    return playlist?.hasCustomCover ? DEMO_COVER_JPEG_BASE64 : null
  }

  async createPlaylist(draft: PlaylistDraft): Promise<CreatedPlaylist> {
    this.assertDestination()
    await this.simulateLatency()
    const id = `demonew${hashString(`${draft.name}:${Date.now()}`).toString(36)}`
    return { id, uri: `spotify:playlist:${id}` }
  }

  async addTracksToPlaylist(_playlistId: string, uris: readonly string[]): Promise<BatchResult> {
    this.assertDestination()
    await this.simulateLatency()
    return splitUnavailable(uris)
  }

  async uploadPlaylistCover(): Promise<void> {
    this.assertDestination()
    await this.simulateLatency()
  }

  async saveToLibrary(uris: readonly string[]): Promise<BatchResult> {
    this.assertDestination()
    await this.simulateLatency()
    return splitUnavailable(uris)
  }

  private assertDestination() {
    if (this.kind !== 'destination') {
      throw new AppError('VALIDATION', 'The demo source account cannot be changed')
    }
  }

  private async simulateLatency(multiplier = 1) {
    if (this.latencyMs > 0) await this.sleep(this.latencyMs * multiplier)
  }
}

function splitUnavailable(uris: readonly string[]): BatchResult {
  return {
    succeeded: uris.filter((uri) => !uri.includes(DEMO_UNAVAILABLE_MARKER)),
    failed: uris.filter((uri) => uri.includes(DEMO_UNAVAILABLE_MARKER)),
  }
}
