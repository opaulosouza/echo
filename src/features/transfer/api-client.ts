import type { z } from 'zod'
import { AppError } from '@/core/domain/errors'
import type {
  AccountRole,
  BatchResult,
  CoverCopyResult,
  CreatedPlaylist,
  LibrarySummary,
  Page,
  PlaylistDraft,
  PlaylistSummary,
  PlaylistTrack,
  SourceLibrary,
} from '@/core/domain/library'
import type { TransferExecutor } from '@/core/transfer/transfer-executor'
import type { AccountsResponse } from '@/shared/contracts'
import {
  accountsResponseSchema,
  batchResultSchema,
  copyCoverResponseSchema,
  createdPlaylistSchema,
  destinationPlaylistsResponseSchema,
  errorBodySchema,
  librarySummarySchema,
  playlistTracksPageSchema,
  sourceLibrarySchema,
} from '@/shared/contracts'

interface RequestOptions {
  body?: unknown
  signal?: AbortSignal
}

export class EchoApiClient implements TransferExecutor {
  private readonly fetchImpl: typeof fetch

  constructor(fetchImpl: typeof fetch = (...args) => fetch(...args)) {
    this.fetchImpl = fetchImpl
  }

  loginUrl(role: AccountRole): string {
    return `/api/auth/login?role=${role}`
  }

  getAccounts(signal?: AbortSignal): Promise<AccountsResponse> {
    return this.request('GET', '/api/accounts', accountsResponseSchema, { signal })
  }

  saveAppKey(clientId: string): Promise<AccountsResponse> {
    return this.request('PUT', '/api/app-key', accountsResponseSchema, { body: { clientId } })
  }

  forgetAppKey(): Promise<AccountsResponse> {
    return this.request('DELETE', '/api/app-key', accountsResponseSchema)
  }

  connectDemo(): Promise<AccountsResponse> {
    return this.request('POST', '/api/auth/demo', accountsResponseSchema)
  }

  logout(role?: AccountRole): Promise<AccountsResponse> {
    return this.request('POST', '/api/auth/logout', accountsResponseSchema, {
      body: role ? { role } : {},
    })
  }

  getLibrarySummary(role: AccountRole, signal?: AbortSignal): Promise<LibrarySummary> {
    return this.request('GET', `/api/accounts/summary?role=${role}`, librarySummarySchema, {
      signal,
    })
  }

  getSourceLibrary(signal?: AbortSignal): Promise<SourceLibrary> {
    return this.request('GET', '/api/source/library', sourceLibrarySchema, { signal })
  }

  async listDestinationPlaylists(signal?: AbortSignal): Promise<PlaylistSummary[]> {
    const response = await this.request(
      'GET',
      '/api/destination/playlists',
      destinationPlaylistsResponseSchema,
      { signal },
    )
    return response.playlists
  }

  getSourcePlaylistTracks(
    playlistId: string,
    offset: number,
    signal?: AbortSignal,
  ): Promise<Page<PlaylistTrack>> {
    return this.request(
      'GET',
      `/api/source/playlists/${encodeURIComponent(playlistId)}/tracks?offset=${offset}`,
      playlistTracksPageSchema,
      { signal },
    )
  }

  createDestinationPlaylist(draft: PlaylistDraft, signal?: AbortSignal): Promise<CreatedPlaylist> {
    return this.request('POST', '/api/destination/playlists', createdPlaylistSchema, {
      body: draft,
      signal,
    })
  }

  addTracksToDestinationPlaylist(
    playlistId: string,
    uris: readonly string[],
    signal?: AbortSignal,
  ): Promise<BatchResult> {
    return this.request(
      'POST',
      `/api/destination/playlists/${encodeURIComponent(playlistId)}/tracks`,
      batchResultSchema,
      { body: { uris }, signal },
    )
  }

  async copyPlaylistCover(
    sourcePlaylistId: string,
    destinationPlaylistId: string,
    signal?: AbortSignal,
  ): Promise<CoverCopyResult> {
    const response = await this.request(
      'PUT',
      `/api/destination/playlists/${encodeURIComponent(destinationPlaylistId)}/cover`,
      copyCoverResponseSchema,
      { body: { sourcePlaylistId }, signal },
    )
    return response.result
  }

  saveToDestinationLibrary(uris: readonly string[], signal?: AbortSignal): Promise<BatchResult> {
    return this.request('PUT', '/api/destination/library', batchResultSchema, {
      body: { uris },
      signal,
    })
  }

  private async request<Schema extends z.ZodType>(
    method: string,
    path: string,
    schema: Schema,
    options: RequestOptions = {},
  ): Promise<z.output<Schema>> {
    let response: Response
    try {
      response = await this.fetchImpl(path, {
        method,
        credentials: 'same-origin',
        cache: 'no-store',
        signal: options.signal,
        headers: options.body === undefined ? undefined : { 'Content-Type': 'application/json' },
        body: options.body === undefined ? undefined : JSON.stringify(options.body),
      })
    } catch (error) {
      if (options.signal?.aborted) throw new AppError('ABORTED', 'Transfer cancelled')
      throw new AppError('UPSTREAM', 'Network error. Check your connection and try again.', {
        cause: error,
      })
    }

    const payload: unknown = await response.json().catch(() => null)

    if (!response.ok) throw toAppError(response.status, payload)

    const parsed = schema.safeParse(payload)
    if (!parsed.success) throw new AppError('UPSTREAM', 'Unexpected response from the server')
    return parsed.data
  }
}

export function toAppError(status: number, payload: unknown): AppError {
  const parsed = errorBodySchema.safeParse(payload)
  if (!parsed.success) return new AppError('UPSTREAM', `Request failed (${status})`)
  const { code, message, retryAfterSeconds } = parsed.data.error
  return new AppError(code, message, { retryAfterSeconds })
}

export const apiClient = new EchoApiClient()
