import { NextRequest } from 'next/server'
import { describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import { AppError } from '@/core/domain/errors'
import { apiRoute, errorResponse, parseBody, parseInput } from './route-handler'

vi.mock('../config/env', () => ({
  getEnv: () => ({ appOrigin: 'http://127.0.0.1:3000' }),
}))

const ok = apiRoute(async () => Response.json({ ok: true }))

function request(
  method: string,
  origin?: string,
  url = 'http://127.0.0.1:3000/api/x',
  extraHeaders: Record<string, string> = {},
) {
  const headers: Record<string, string> = { host: new URL(url).host, ...extraHeaders }
  if (origin) headers.origin = origin
  return new NextRequest(url, { method, headers })
}

describe('apiRoute', () => {
  it('lets safe methods through without an Origin header', async () => {
    expect((await ok(request('GET'), {})).status).toBe(200)
  })

  it('accepts mutations from the app origin', async () => {
    expect((await ok(request('POST', 'http://127.0.0.1:3000'), {})).status).toBe(200)
  })

  it('accepts mutations from the request host, for preview deployments', async () => {
    const response = await ok(
      request('PUT', 'https://preview.example', 'https://preview.example/api/x'),
      {},
    )
    expect(response.status).toBe(200)
  })

  it('accepts the host forwarded by a proxy such as Vercel', async () => {
    const response = await ok(
      request('POST', 'https://echo.example', 'http://internal:3000/api/x', {
        'x-forwarded-host': 'echo.example',
      }),
      {},
    )
    expect(response.status).toBe(200)
  })

  it('blocks cross-origin and origin-less mutations', async () => {
    for (const origin of ['https://evil.example', undefined]) {
      const response = await ok(request('POST', origin), {})
      expect(response.status).toBe(400)
      expect(await response.json()).toEqual({
        error: { code: 'VALIDATION', message: 'Request blocked: it did not come from this site' },
      })
    }
  })

  it('serializes thrown errors', async () => {
    const failing = apiRoute(async () => {
      throw new AppError('RATE_LIMITED', 'Slow down', { retryAfterSeconds: 30 })
    })
    const response = await failing(request('GET'), {})
    expect(response.status).toBe(429)
    expect(response.headers.get('retry-after')).toBe('30')
    expect(await response.json()).toEqual({
      error: { code: 'RATE_LIMITED', message: 'Slow down', retryAfterSeconds: 30 },
    })
  })
})

describe('errorResponse', () => {
  it('maps codes to HTTP statuses', async () => {
    const statuses = {
      NOT_CONFIGURED: 503,
      NOT_CONNECTED: 401,
      SESSION_EXPIRED: 401,
      ACCOUNT_NOT_ALLOWED: 403,
      VALIDATION: 400,
      UPSTREAM: 502,
      ABORTED: 409,
    } as const
    for (const [code, status] of Object.entries(statuses)) {
      expect(errorResponse(new AppError(code as keyof typeof statuses, 'x')).status).toBe(status)
    }
  })

  it('hides unexpected errors', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const response = errorResponse(new Error('database password leaked'))
    expect(response.status).toBe(502)
    expect(JSON.stringify(await response.json())).not.toContain('password')
    expect(log).toHaveBeenCalled()
  })
})

describe('input parsing', () => {
  const schema = z.object({ uris: z.array(z.string()).min(1) })

  it('parses valid JSON bodies', async () => {
    const body = new Request('http://x', { method: 'POST', body: '{"uris":["a"]}' })
    await expect(parseBody(body, schema)).resolves.toEqual({ uris: ['a'] })
  })

  it('rejects invalid JSON and schema mismatches as VALIDATION', async () => {
    await expect(
      parseBody(new Request('http://x', { method: 'POST', body: '{' }), schema),
    ).rejects.toThrow('valid JSON')
    expect(() => parseInput(schema, { uris: [] })).toThrow(/^uris: /)
    expect(() => parseInput(z.string(), 1)).toThrow(AppError)
  })
})
