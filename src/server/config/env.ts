import 'server-only'
import { z } from 'zod'
import { AppError } from '@/core/domain/errors'

const optionalString = z.preprocess(
  (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
  z.string().trim().min(1).optional(),
)

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
    APP_URL: z.url({ protocol: /^https?$/ }).optional(),
    VERCEL_PROJECT_PRODUCTION_URL: optionalString,
    SESSION_SECRET: z
      .string({ error: 'SESSION_SECRET is required. Generate one with `openssl rand -base64 32`.' })
      .min(32, 'SESSION_SECRET must be at least 32 characters long.'),
    SPOTIFY_CLIENT_ID: optionalString,
    SPOTIFY_CLIENT_SECRET: optionalString,
  })
  .refine((env) => Boolean(env.SPOTIFY_CLIENT_ID) === Boolean(env.SPOTIFY_CLIENT_SECRET), {
    message:
      'Set both SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET, or neither to run in demo mode.',
  })
  .transform((env) => {
    const appUrl = new URL(
      env.APP_URL ??
        (env.VERCEL_PROJECT_PRODUCTION_URL
          ? `https://${env.VERCEL_PROJECT_PRODUCTION_URL}`
          : 'http://127.0.0.1:3000'),
    )
    return {
      isProduction: env.NODE_ENV === 'production',
      appOrigin: appUrl.origin,
      sessionSecret: env.SESSION_SECRET,
      spotify:
        env.SPOTIFY_CLIENT_ID && env.SPOTIFY_CLIENT_SECRET
          ? {
              clientId: env.SPOTIFY_CLIENT_ID,
              clientSecret: env.SPOTIFY_CLIENT_SECRET,
              redirectUri: `${appUrl.origin}/api/auth/callback`,
            }
          : null,
    }
  })

export type Env = z.output<typeof envSchema>
export type SpotifyConfig = NonNullable<Env['spotify']>

export function parseEnv(source: Record<string, string | undefined>): Env {
  const result = envSchema.safeParse(source)
  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `- ${issue.path.join('.') || 'env'}: ${issue.message}`)
      .join('\n')
    throw new Error(`Invalid environment configuration:\n${details}`)
  }
  return result.data
}

let cachedEnv: Env | undefined

export function getEnv(): Env {
  cachedEnv ??= parseEnv(process.env)
  return cachedEnv
}

export function requireSpotifyConfig(): SpotifyConfig {
  const { spotify } = getEnv()
  if (!spotify) {
    throw new AppError(
      'NOT_CONFIGURED',
      'Spotify is not configured on this server. Try the demo, or run your own copy with your own Spotify app.',
    )
  }
  return spotify
}
