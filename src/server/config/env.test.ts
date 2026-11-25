import { describe, expect, it } from 'vitest'
import { parseEnv } from './env'

const secret = 'x'.repeat(32)

describe('parseEnv', () => {
  it('runs in demo-only mode without Spotify credentials', () => {
    const env = parseEnv({
      SESSION_SECRET: secret,
      SPOTIFY_CLIENT_ID: '',
      SPOTIFY_CLIENT_SECRET: ' ',
    })
    expect(env.spotify).toBeNull()
    expect(env.appOrigin).toBe('http://127.0.0.1:3000')
    expect(env.isProduction).toBe(false)
  })

  it('builds the redirect URI from APP_URL', () => {
    const env = parseEnv({
      NODE_ENV: 'production',
      APP_URL: 'https://muda.example/',
      SESSION_SECRET: secret,
      SPOTIFY_CLIENT_ID: 'id',
      SPOTIFY_CLIENT_SECRET: 'secret',
    })
    expect(env.spotify).toEqual({
      clientId: 'id',
      clientSecret: 'secret',
      redirectUri: 'https://muda.example/api/auth/callback',
    })
    expect(env.isProduction).toBe(true)
  })

  it('falls back to the Vercel production URL', () => {
    const env = parseEnv({
      SESSION_SECRET: secret,
      VERCEL_PROJECT_PRODUCTION_URL: 'muda.vercel.app',
    })
    expect(env.appOrigin).toBe('https://muda.vercel.app')
  })

  it('requires a long session secret', () => {
    expect(() => parseEnv({})).toThrow('SESSION_SECRET is required')
    expect(() => parseEnv({ SESSION_SECRET: 'short' })).toThrow('at least 32 characters')
  })

  it('requires both Spotify credentials together', () => {
    expect(() => parseEnv({ SESSION_SECRET: secret, SPOTIFY_CLIENT_ID: 'id' })).toThrow(
      'Set both SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET',
    )
  })

  it('rejects invalid app URLs', () => {
    expect(() => parseEnv({ SESSION_SECRET: secret, APP_URL: 'ftp://x' })).toThrow('APP_URL')
  })
})
