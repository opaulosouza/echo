import 'server-only'
import { AppError, isAppError } from '@/core/domain/errors'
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
import { LIBRARY_BATCH_SIZE, PLAYLIST_ITEMS_BATCH_SIZE } from '@/core/transfer/limits'
import { chunk } from '@/core/utils/chunk'
import type { SpotifyHttpClient } from './http-client'
import {
  coverImagesSchema,
  cursorPagingSchema,
  isMosaicCover,
  mapArtist,
  mapCreatedPlaylist,
  mapItems,
  mapPlaylist,
  mapPlaylistItem,
  mapProfile,
  mapSavedAlbum,
  mapSavedTrack,
  parsePaging,
} from './mappers'

const PAGE_LIMIT = 50
const MAX_COVER_BASE64_BYTES = 256 * 1024
const ALLOWED_IMAGE_HOSTS = [/\.scdn\.co$/, /\.spotifycdn\.com$/]

export const ARTIST_FOLLOW_UNSUPPORTED_MESSAGE =
  'Spotify no longer accepts following artists through its API for this app.'

export interface SpotifyGatewayOptions {
  client: SpotifyHttpClient
  currentUserId: string
  fetchImpl?: typeof fetch
}

export class SpotifyMusicGateway implements MusicGateway {
  private readonly client: SpotifyHttpClient
  private readonly currentUserId: string
  private readonly fetchImpl: typeof fetch

  constructor(options: SpotifyGatewayOptions) {
    this.client = options.client
    this.currentUserId = options.currentUserId
    this.fetchImpl = options.fetchImpl ?? fetch
  }

  async getProfile(): Promise<AccountProfile> {
    return mapProfile(await this.client.get('/me'))
  }

  async getLibrary(): Promise<SourceLibrary> {
    const [playlists, likedTracks, savedAlbums, followedArtists] = await Promise.all([
      this.listPlaylists(),
      this.collectPages('/me/tracks', mapSavedTrack),
      this.collectPages('/me/albums', mapSavedAlbum),
      this.listFollowedArtists(),
    ])
    return { playlists, likedTracks, savedAlbums, followedArtists }
  }

  async getLibrarySummary(): Promise<LibrarySummary> {
    const [playlists, likedTracks] = await Promise.all([
      this.client.get('/me/playlists', { query: { limit: 1 } }),
      this.client.get('/me/tracks', { query: { limit: 1 } }),
    ])
    return {
      playlists: parsePaging(playlists).total ?? 0,
      likedTracks: parsePaging(likedTracks).total ?? 0,
    }
  }

  listPlaylists(): Promise<PlaylistSummary[]> {
    return this.collectPages('/me/playlists', (raw) => mapPlaylist(raw, this.currentUserId))
  }

  async getPlaylistTracks(
    playlistId: string,
    offset: number,
    limit: number,
  ): Promise<Page<PlaylistTrack>> {
    const items: PlaylistTrack[] = []
    let currentOffset = offset
    let total = 0
    let hasMore = true

    while (hasMore && currentOffset - offset < limit) {
      const page = parsePaging(
        await this.client.get(`/playlists/${encodeURIComponent(playlistId)}/items`, {
          query: {
            offset: currentOffset,
            limit: Math.min(PAGE_LIMIT, limit - (currentOffset - offset)),
            additional_types: 'track,episode',
          },
          forbiddenCode: 'UPSTREAM',
          forbiddenMessage:
            'Spotify only shares the tracks of playlists you own or collaborate on.',
        }),
      )
      items.push(...mapItems(page.items, mapPlaylistItem))
      currentOffset += page.items.length
      total = page.total ?? currentOffset
      hasMore = Boolean(page.next) && page.items.length > 0
    }

    return { items, nextOffset: hasMore ? currentOffset : null, total }
  }

  async getPlaylistCoverJpeg(playlistId: string): Promise<string | null> {
    const parsed = coverImagesSchema.safeParse(
      await this.client.get(`/playlists/${encodeURIComponent(playlistId)}/images`),
    )
    const url = parsed.success ? parsed.data?.[0]?.url : undefined
    if (!url || isMosaicCover(url) || !isAllowedImageUrl(url)) return null

    const response = await this.fetchImpl(url, { cache: 'no-store' }).catch(() => null)
    if (!response?.ok || !response.headers.get('content-type')?.includes('image/jpeg')) return null

    const base64 = Buffer.from(await response.arrayBuffer()).toString('base64')
    return base64.length <= MAX_COVER_BASE64_BYTES ? base64 : null
  }

  async createPlaylist(draft: PlaylistDraft): Promise<CreatedPlaylist> {
    return mapCreatedPlaylist(
      await this.client.post('/me/playlists', {
        json: {
          name: draft.name,
          public: draft.isPublic,
          ...(draft.description ? { description: draft.description } : {}),
        },
      }),
    )
  }

  async addTracksToPlaylist(playlistId: string, uris: readonly string[]): Promise<BatchResult> {
    const path = `/playlists/${encodeURIComponent(playlistId)}/items`
    return this.sendInBatches(uris, PLAYLIST_ITEMS_BATCH_SIZE, (batch) =>
      this.client.post(path, {
        json: { uris: batch },
        forbiddenCode: 'UPSTREAM',
        forbiddenMessage: 'Spotify did not allow adding tracks to this playlist.',
      }),
    )
  }

  async uploadPlaylistCover(playlistId: string, jpegBase64: string): Promise<void> {
    await this.client.put(`/playlists/${encodeURIComponent(playlistId)}/images`, {
      rawBody: jpegBase64,
      contentType: 'image/jpeg',
      forbiddenCode: 'UPSTREAM',
      forbiddenMessage: 'Spotify did not allow changing this playlist cover.',
    })
  }

  async saveToLibrary(uris: readonly string[]): Promise<BatchResult> {
    const artists = uris.filter((uri) => uri.startsWith('spotify:artist:'))
    const others = uris.filter((uri) => !uri.startsWith('spotify:artist:'))
    const results = await Promise.all([
      this.sendInBatches(others, LIBRARY_BATCH_SIZE, (batch) => this.putLibrary(batch)),
      this.saveArtists(artists),
    ])
    return mergeResults(results)
  }

  private async saveArtists(uris: readonly string[]): Promise<BatchResult> {
    const results: BatchResult[] = []
    for (const batch of chunk(uris, LIBRARY_BATCH_SIZE)) {
      try {
        await this.putLibrary(batch)
        results.push({ succeeded: [...batch], failed: [] })
      } catch (error) {
        if (!isAppError(error, 'VALIDATION')) throw error
        results.push(await this.followArtistsWithLegacyEndpoint(batch))
      }
    }
    return mergeResults(results)
  }

  private async followArtistsWithLegacyEndpoint(uris: readonly string[]): Promise<BatchResult> {
    try {
      return await this.withItemFallback(uris, (batch) =>
        this.client.put('/me/following', {
          query: { type: 'artist', ids: batch.map(idFromUri).join(',') },
        }),
      )
    } catch (error) {
      if (isAppError(error, 'UPSTREAM')) {
        throw new AppError('UPSTREAM', ARTIST_FOLLOW_UNSUPPORTED_MESSAGE, { cause: error })
      }
      throw error
    }
  }

  private putLibrary(uris: readonly string[]) {
    return this.client.put('/me/library', { query: { uris: uris.join(',') } })
  }

  private async sendInBatches(
    uris: readonly string[],
    size: number,
    send: (batch: readonly string[]) => Promise<unknown>,
  ): Promise<BatchResult> {
    const results: BatchResult[] = []
    for (const batch of chunk(uris, size)) {
      results.push(await this.withItemFallback(batch, send))
    }
    return mergeResults(results)
  }

  private async withItemFallback(
    uris: readonly string[],
    send: (batch: readonly string[]) => Promise<unknown>,
  ): Promise<BatchResult> {
    try {
      await send(uris)
      return { succeeded: [...uris], failed: [] }
    } catch (error) {
      if (!isAppError(error, 'VALIDATION')) throw error
    }

    const result: BatchResult = { succeeded: [], failed: [] }
    for (const uri of uris) {
      try {
        await send([uri])
        result.succeeded.push(uri)
      } catch (error) {
        if (!isAppError(error, 'VALIDATION')) throw error
        result.failed.push(uri)
      }
    }
    return result
  }

  private async collectPages<T>(path: string, mapItem: (raw: unknown) => T | null): Promise<T[]> {
    const items: T[] = []
    let next: string | null = path
    let query: { limit: number } | undefined = { limit: PAGE_LIMIT }
    while (next) {
      const page = parsePaging(await this.client.get(next, { query }))
      items.push(...mapItems(page.items, mapItem))
      next = page.items.length > 0 ? (page.next ?? null) : null
      query = undefined
    }
    return items
  }

  private async listFollowedArtists() {
    const artists = []
    let after: string | undefined
    for (;;) {
      const parsed = cursorPagingSchema.safeParse(
        await this.client.get('/me/following', {
          query: { type: 'artist', limit: PAGE_LIMIT, after },
        }),
      )
      if (!parsed.success) throw new AppError('UPSTREAM', 'Unexpected followed artists response')
      const page = parsed.data.artists
      artists.push(...mapItems(page.items, mapArtist))
      after = page.cursors?.after ?? undefined
      if (!page.next || !after || page.items.length === 0) return artists
    }
  }
}

function idFromUri(uri: string): string {
  return uri.split(':').at(-1) ?? uri
}

function mergeResults(results: readonly BatchResult[]): BatchResult {
  return {
    succeeded: results.flatMap((result) => result.succeeded),
    failed: results.flatMap((result) => result.failed),
  }
}

export function isAllowedImageUrl(value: string): boolean {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && ALLOWED_IMAGE_HOSTS.some((host) => host.test(url.hostname))
  } catch {
    return false
  }
}
