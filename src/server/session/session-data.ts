import 'server-only'
import { z } from 'zod'

const profileSchema = z.object({
  id: z.string(),
  accountId: z.string(),
  displayName: z.string(),
  imageUrl: z.string().nullable(),
  provider: z.enum(['spotify', 'demo']),
})

export const spotifyTokensSchema = z.object({
  accessToken: z.string(),
  refreshToken: z.string(),
  expiresAt: z.number(),
})
export type SpotifyTokens = z.infer<typeof spotifyTokensSchema>

export const storedAccountSchema = z.discriminatedUnion('provider', [
  z.object({ provider: z.literal('spotify'), profile: profileSchema, tokens: spotifyTokensSchema }),
  z.object({ provider: z.literal('demo'), profile: profileSchema }),
])
export type StoredAccount = z.infer<typeof storedAccountSchema>

export const sessionDataSchema = z.object({
  source: storedAccountSchema.optional(),
  destination: storedAccountSchema.optional(),
})
export type SessionData = z.infer<typeof sessionDataSchema>

export const oauthStateSchema = z.object({
  state: z.string().min(16),
  role: z.enum(['source', 'destination']),
})
export type OAuthState = z.infer<typeof oauthStateSchema>
