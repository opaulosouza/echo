import { describe, expect, it } from 'vitest'
import { parseEnv } from './env'

const secret = 'x'.repeat(32)

describe('parseEnv', () => {
  it('defaults to the local origin', () => {
    const env = parseEnv({ SESSION_SECRET: secret, VERCEL_PROJECT_PRODUCTION_URL: ' ' })
    expect(env.redirectUri).toBe('http://127.0.0.1:3000/api/auth/callback')
    expect(env.appOrigin).toBe('http://127.0.0.1:3000')
    expect(env.isProduction).toBe(false)
  })

  it('builds the redirect URI from APP_URL', () => {
    const env = parseEnv({
      NODE_ENV: 'production',
      APP_URL: 'https://echo.example/',
      SESSION_SECRET: secret,
    })
    expect(env.redirectUri).toBe('https://echo.example/api/auth/callback')
    expect(env.isProduction).toBe(true)
  })

  it('falls back to the Vercel production URL', () => {
    const env = parseEnv({
      SESSION_SECRET: secret,
      VERCEL_PROJECT_PRODUCTION_URL: 'echo.vercel.app',
    })
    expect(env.appOrigin).toBe('https://echo.vercel.app')
  })

  it('requires a long session secret', () => {
    expect(() => parseEnv({})).toThrow('SESSION_SECRET is required')
    expect(() => parseEnv({ SESSION_SECRET: 'short' })).toThrow('at least 32 characters')
  })

  it('rejects invalid app URLs', () => {
    expect(() => parseEnv({ SESSION_SECRET: secret, APP_URL: 'ftp://x' })).toThrow('APP_URL')
  })
})
