import 'server-only'
import type { ErrorCode } from '@/core/domain/errors'
import { AppError } from '@/core/domain/errors'
import type { Sleep } from '@/core/utils/sleep'
import { sleep as defaultSleep } from '@/core/utils/sleep'

export const SPOTIFY_API_URL = 'https://api.spotify.com/v1'
export const MAX_SERVER_RATE_LIMIT_WAIT_SECONDS = 10
const MAX_RATE_LIMIT_RETRIES = 2
const MAX_SERVER_ERROR_RETRIES = 2
const SERVER_ERROR_BACKOFF_MS = 400
const DEFAULT_RETRY_AFTER_SECONDS = 1

export const ACCOUNT_NOT_ALLOWED_MESSAGE =
  'Spotify refused this account. While the app is in development mode, Spotify only lets up to 5 allowlisted users sign in. Try the demo, or self-host Muda with your own Spotify app.'

export interface TokenProvider {
  getAccessToken(): Promise<string>
  refreshAccessToken(): Promise<string>
}

export type Query = Record<string, string | number | undefined>

export interface RequestOptions {
  query?: Query
  json?: unknown
  rawBody?: string
  contentType?: string
  forbiddenCode?: ErrorCode
  forbiddenMessage?: string
}

export interface SpotifyHttpClientOptions {
  tokens: TokenProvider
  fetchImpl?: typeof fetch
  sleep?: Sleep
  baseUrl?: string
}

export class SpotifyHttpClient {
  private readonly tokens: TokenProvider
  private readonly fetchImpl: typeof fetch
  private readonly sleep: Sleep
  private readonly baseUrl: string

  constructor(options: SpotifyHttpClientOptions) {
    this.tokens = options.tokens
    this.fetchImpl = options.fetchImpl ?? fetch
    this.sleep = options.sleep ?? defaultSleep
    this.baseUrl = options.baseUrl ?? SPOTIFY_API_URL
  }

  get(pathOrUrl: string, options?: RequestOptions) {
    return this.request('GET', pathOrUrl, options)
  }

  post(path: string, options?: RequestOptions) {
    return this.request('POST', path, options)
  }

  put(path: string, options?: RequestOptions) {
    return this.request('PUT', path, options)
  }

  async request(method: string, pathOrUrl: string, options: RequestOptions = {}): Promise<unknown> {
    const url = this.buildUrl(pathOrUrl, options.query)
    let accessToken = await this.tokens.getAccessToken()
    let refreshed = false
    let rateLimitRetries = 0
    let serverErrorRetries = 0

    for (;;) {
      let response: Response
      try {
        response = await this.fetchImpl(url, {
          method,
          headers: this.headers(accessToken, options),
          body:
            options.rawBody ??
            (options.json === undefined ? undefined : JSON.stringify(options.json)),
          cache: 'no-store',
        })
      } catch (error) {
        if (serverErrorRetries < MAX_SERVER_ERROR_RETRIES) {
          serverErrorRetries += 1
          await this.sleep(SERVER_ERROR_BACKOFF_MS * 2 ** (serverErrorRetries - 1))
          continue
        }
        throw new AppError('UPSTREAM', 'Could not reach Spotify', { cause: error })
      }

      if (response.ok) return parseBody(response)

      if (response.status === 401) {
        if (refreshed) {
          throw new AppError('SESSION_EXPIRED', 'Your Spotify session expired. Please reconnect.')
        }
        refreshed = true
        try {
          accessToken = await this.tokens.refreshAccessToken()
        } catch (error) {
          throw new AppError('SESSION_EXPIRED', 'Your Spotify session expired. Please reconnect.', {
            cause: error,
          })
        }
        continue
      }

      if (response.status === 429) {
        const retryAfterSeconds = parseRetryAfter(response.headers.get('Retry-After'))
        if (
          retryAfterSeconds <= MAX_SERVER_RATE_LIMIT_WAIT_SECONDS &&
          rateLimitRetries < MAX_RATE_LIMIT_RETRIES
        ) {
          rateLimitRetries += 1
          await this.sleep(retryAfterSeconds * 1000)
          continue
        }
        throw new AppError('RATE_LIMITED', 'Spotify rate limit reached', { retryAfterSeconds })
      }

      if (response.status >= 500) {
        if (serverErrorRetries < MAX_SERVER_ERROR_RETRIES) {
          serverErrorRetries += 1
          await this.sleep(SERVER_ERROR_BACKOFF_MS * 2 ** (serverErrorRetries - 1))
          continue
        }
        throw new AppError(
          'UPSTREAM',
          `Spotify is having trouble (${response.status}). Try again later.`,
        )
      }

      const detail = await readErrorMessage(response)

      if (response.status === 403) {
        throw new AppError(
          options.forbiddenCode ?? 'ACCOUNT_NOT_ALLOWED',
          options.forbiddenMessage ?? ACCOUNT_NOT_ALLOWED_MESSAGE,
        )
      }

      if (response.status === 400) {
        throw new AppError('VALIDATION', detail ?? 'Spotify rejected the request')
      }

      throw new AppError(
        'UPSTREAM',
        detail ? `Spotify error ${response.status}: ${detail}` : `Spotify error ${response.status}`,
      )
    }
  }

  private buildUrl(pathOrUrl: string, query?: Query): URL {
    const url = pathOrUrl.startsWith('https://')
      ? new URL(pathOrUrl)
      : new URL(`${this.baseUrl}${pathOrUrl}`)
    if (url.origin !== new URL(this.baseUrl).origin) {
      throw new AppError('UPSTREAM', 'Refusing to call a non-Spotify URL')
    }
    for (const [key, value] of Object.entries(query ?? {})) {
      if (value !== undefined) url.searchParams.set(key, String(value))
    }
    return url
  }

  private headers(accessToken: string, options: RequestOptions): HeadersInit {
    const headers: Record<string, string> = { Authorization: `Bearer ${accessToken}` }
    if (options.rawBody !== undefined) headers['Content-Type'] = options.contentType ?? 'text/plain'
    else if (options.json !== undefined) headers['Content-Type'] = 'application/json'
    return headers
  }
}

export function parseRetryAfter(value: string | null): number {
  if (!value) return DEFAULT_RETRY_AFTER_SECONDS
  const seconds = Number(value)
  if (Number.isFinite(seconds) && seconds >= 0) return Math.ceil(seconds)
  const date = Date.parse(value)
  if (Number.isFinite(date)) return Math.max(0, Math.ceil((date - Date.now()) / 1000))
  return DEFAULT_RETRY_AFTER_SECONDS
}

async function parseBody(response: Response): Promise<unknown> {
  const text = await response.text()
  if (!text) return null
  try {
    return JSON.parse(text)
  } catch {
    return text
  }
}

async function readErrorMessage(response: Response): Promise<string | undefined> {
  const body = await parseBody(response).catch(() => null)
  if (body && typeof body === 'object' && 'error' in body) {
    const error = (body as { error: unknown }).error
    if (typeof error === 'string') return error
    if (error && typeof error === 'object' && 'message' in error) {
      const message = (error as { message: unknown }).message
      if (typeof message === 'string') return message
    }
  }
  return undefined
}
