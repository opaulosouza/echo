import 'server-only'
import { z } from 'zod'
import { AppError } from '@/core/domain/errors'
import type {
  AccountProfile,
  CreatedPlaylist,
  FollowedArtist,
  PlaylistSummary,
  PlaylistTrack,
  SavedItem,
} from '@/core/domain/library'

const imageSchema = z.object({ url: z.string() })
const imagesSchema = z.array(imageSchema).nullish()
const countSchema = z.object({ total: z.number().int().nonnegative() }).nullish()
const playableSchema = z.object({ uri: z.string() }).nullish()

export const pagingSchema = z.object({
  items: z.array(z.unknown()),
  next: z.string().nullish(),
  total: z.number().int().nonnegative().optional(),
  offset: z.number().int().nonnegative().optional(),
})
export type SpotifyPaging = z.infer<typeof pagingSchema>

export const cursorPagingSchema = z.object({
  artists: z.object({
    items: z.array(z.unknown()),
    next: z.string().nullish(),
    cursors: z.object({ after: z.string().nullish() }).nullish(),
    total: z.number().int().nonnegative().optional(),
  }),
})

const userSchema = z.object({
  id: z.string(),
  display_name: z.string().nullish(),
  images: imagesSchema,
  account_id: z.string().nullish(),
})

const playlistSchema = z.object({
  id: z.string(),
  uri: z.string(),
  name: z.string(),
  description: z.string().nullish(),
  public: z.boolean().nullish(),
  collaborative: z.boolean().nullish(),
  owner: z.object({ id: z.string(), display_name: z.string().nullish() }),
  images: imagesSchema,
  items: countSchema,
  tracks: countSchema,
})

const playlistItemSchema = z.object({
  is_local: z.boolean().nullish(),
  item: playableSchema,
  track: playableSchema,
})

const savedTrackSchema = z.object({
  added_at: z.string(),
  track: playableSchema,
  item: playableSchema,
})

const savedAlbumSchema = z.object({ added_at: z.string(), album: playableSchema })

const artistSchema = z.object({ uri: z.string(), name: z.string() })

const createdPlaylistSchema = z.object({ id: z.string(), uri: z.string() })

export const coverImagesSchema = z.array(imageSchema).nullish()

function parseOrThrow<T>(schema: z.ZodType<T>, raw: unknown, what: string): T {
  const parsed = schema.safeParse(raw)
  if (!parsed.success) throw new AppError('UPSTREAM', `Unexpected ${what} response from Spotify`)
  return parsed.data
}

export function parsePaging(raw: unknown): SpotifyPaging {
  return parseOrThrow(pagingSchema, raw, 'list')
}

export function mapItems<T>(items: readonly unknown[], mapItem: (raw: unknown) => T | null): T[] {
  return items.flatMap((raw) => {
    const mapped = mapItem(raw)
    return mapped === null ? [] : [mapped]
  })
}

export function isMosaicCover(url: string): boolean {
  return url.includes('mosaic')
}

export function mapProfile(raw: unknown): AccountProfile {
  const user = parseOrThrow(userSchema, raw, 'profile')
  return {
    id: user.id,
    accountId: user.account_id ?? user.id,
    displayName: user.display_name || user.id,
    imageUrl: user.images?.[0]?.url ?? null,
    provider: 'spotify',
  }
}

export function mapPlaylist(raw: unknown, currentUserId: string): PlaylistSummary | null {
  const parsed = playlistSchema.safeParse(raw)
  if (!parsed.success) return null
  const playlist = parsed.data
  const cover = playlist.images?.[0]?.url ?? null
  const ownership =
    playlist.owner.id === currentUserId
      ? 'owned'
      : playlist.collaborative
        ? 'collaborative'
        : 'followed'
  return {
    id: playlist.id,
    uri: playlist.uri,
    name: playlist.name,
    description: playlist.description ?? '',
    isPublic: playlist.public ?? false,
    ownership,
    ownerName: playlist.owner.display_name || playlist.owner.id,
    trackCount: playlist.items?.total ?? playlist.tracks?.total ?? 0,
    imageUrl: cover,
    hasCustomCover: cover !== null && !isMosaicCover(cover),
  }
}

export function mapPlaylistItem(raw: unknown): PlaylistTrack | null {
  const parsed = playlistItemSchema.safeParse(raw)
  if (!parsed.success) return null
  const playable = parsed.data.item ?? parsed.data.track
  if (!playable) return null
  const isLocal = parsed.data.is_local === true || playable.uri.startsWith('spotify:local:')
  return { uri: playable.uri, isLocal }
}

export function mapSavedTrack(raw: unknown): SavedItem | null {
  const parsed = savedTrackSchema.safeParse(raw)
  if (!parsed.success) return null
  const playable = parsed.data.track ?? parsed.data.item
  if (!playable || playable.uri.startsWith('spotify:local:')) return null
  return { uri: playable.uri, addedAt: parsed.data.added_at }
}

export function mapSavedAlbum(raw: unknown): SavedItem | null {
  const parsed = savedAlbumSchema.safeParse(raw)
  if (!parsed.success || !parsed.data.album) return null
  return { uri: parsed.data.album.uri, addedAt: parsed.data.added_at }
}

export function mapArtist(raw: unknown): FollowedArtist | null {
  const parsed = artistSchema.safeParse(raw)
  return parsed.success ? parsed.data : null
}

export function mapCreatedPlaylist(raw: unknown): CreatedPlaylist {
  return parseOrThrow(createdPlaylistSchema, raw, 'create playlist')
}
