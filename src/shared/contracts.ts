import { z } from 'zod'
import { errorCodes } from '@/core/domain/errors'
import type {
  BatchResult,
  CreatedPlaylist,
  FollowedArtist,
  LibrarySummary,
  Page,
  PlaylistDraft,
  PlaylistSummary,
  PlaylistTrack,
  SavedItem,
  SourceLibrary,
} from '@/core/domain/library'

export const PLAYLIST_TRACKS_PAGE_SIZE = 200

export const resourceIdSchema = z.string().regex(/^[A-Za-z0-9]{1,64}$/, 'Invalid id')

export const spotifyUriSchema = z
  .string()
  .regex(
    /^spotify:(track|album|artist|playlist|episode|show|audiobook|user):[A-Za-z0-9]{1,64}$/,
    'Invalid Spotify URI',
  )

export const roleSchema = z.enum(['source', 'destination'])

export const accountViewSchema = z.object({
  id: z.string(),
  displayName: z.string(),
  imageUrl: z.string().nullable(),
  provider: z.enum(['spotify', 'demo']),
})
export type AccountView = z.infer<typeof accountViewSchema>

export const clientIdSchema = z
  .string()
  .trim()
  .regex(/^[0-9a-f]{32}$/i, 'A Client ID has 32 letters and numbers')
  .transform((value) => value.toLowerCase())

export const appKeyRequestSchema = z.object({ clientId: clientIdSchema })

export const accountsResponseSchema = z.object({
  appKey: z.string().nullable(),
  source: accountViewSchema.nullable(),
  destination: accountViewSchema.nullable(),
})
export type AccountsResponse = z.infer<typeof accountsResponseSchema>

export const playlistSummarySchema = z.object({
  id: z.string(),
  uri: z.string(),
  name: z.string(),
  description: z.string(),
  isPublic: z.boolean(),
  ownership: z.enum(['owned', 'collaborative', 'followed']),
  ownerName: z.string(),
  trackCount: z.number().int().nonnegative(),
  imageUrl: z.string().nullable(),
  hasCustomCover: z.boolean(),
}) satisfies z.ZodType<PlaylistSummary>

const savedItemSchema = z.object({
  uri: z.string(),
  addedAt: z.string(),
}) satisfies z.ZodType<SavedItem>
const followedArtistSchema = z.object({
  uri: z.string(),
  name: z.string(),
}) satisfies z.ZodType<FollowedArtist>

export const sourceLibrarySchema = z.object({
  playlists: z.array(playlistSummarySchema),
  likedTracks: z.array(savedItemSchema),
  savedAlbums: z.array(savedItemSchema),
  followedArtists: z.array(followedArtistSchema),
}) satisfies z.ZodType<SourceLibrary>

export const librarySummarySchema = z.object({
  playlists: z.number().int().nonnegative(),
  likedTracks: z.number().int().nonnegative(),
}) satisfies z.ZodType<LibrarySummary>

export const playlistTracksQuerySchema = z.object({
  offset: z.coerce.number().int().min(0).max(1_000_000).default(0),
})

export const playlistTracksPageSchema = z.object({
  items: z.array(z.object({ uri: z.string(), isLocal: z.boolean() })),
  nextOffset: z.number().int().nonnegative().nullable(),
  total: z.number().int().nonnegative(),
}) satisfies z.ZodType<Page<PlaylistTrack>>

export const destinationPlaylistsResponseSchema = z.object({
  playlists: z.array(playlistSummarySchema),
})

export const createPlaylistRequestSchema = z.object({
  name: z.string().trim().min(1).max(200),
  description: z.string().max(300),
  isPublic: z.boolean(),
}) satisfies z.ZodType<PlaylistDraft>

export const createdPlaylistSchema = z.object({
  id: z.string(),
  uri: z.string(),
}) satisfies z.ZodType<CreatedPlaylist>

export const addTracksRequestSchema = z.object({
  uris: z
    .array(z.string().regex(/^spotify:(track|episode):[A-Za-z0-9]{1,64}$/))
    .min(1)
    .max(100),
})

export const batchResultSchema = z.object({
  succeeded: z.array(z.string()),
  failed: z.array(z.string()),
}) satisfies z.ZodType<BatchResult>

export const copyCoverRequestSchema = z.object({ sourcePlaylistId: resourceIdSchema })

export const copyCoverResponseSchema = z.object({ result: z.enum(['copied', 'skipped']) })

export const saveLibraryRequestSchema = z.object({
  uris: z.array(spotifyUriSchema).min(1).max(40),
})

export const logoutRequestSchema = z.object({ role: roleSchema.optional() })

export const errorBodySchema = z.object({
  error: z.object({
    code: z.enum(errorCodes),
    message: z.string(),
    retryAfterSeconds: z.number().optional(),
  }),
})
export type ErrorBody = z.infer<typeof errorBodySchema>

export const authErrorCodes = [
  'NOT_CONFIGURED',
  'ACCOUNT_NOT_ALLOWED',
  'ACCESS_DENIED',
  'INVALID_STATE',
  'SAME_ACCOUNT',
  'UPSTREAM',
] as const
export type AuthErrorCode = (typeof authErrorCodes)[number]
