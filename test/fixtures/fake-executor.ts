import { vi } from 'vitest'
import type {
  BatchResult,
  CoverCopyResult,
  CreatedPlaylist,
  Page,
  PlaylistDraft,
  PlaylistSummary,
  PlaylistTrack,
} from '@/core/domain/library'
import type { TransferExecutor } from '@/core/transfer/transfer-executor'

export interface FakeExecutorState {
  destinationPlaylists: PlaylistSummary[]
  sourceTracks: Record<string, PlaylistTrack[]>
  pageSize: number
}

export function trackUris(prefix: string, count: number): PlaylistTrack[] {
  return Array.from({ length: count }, (_, index) => ({
    uri: `spotify:track:${prefix}${index}`,
    isLocal: false,
  }))
}

export function createFakeExecutor(state: Partial<FakeExecutorState> = {}) {
  const destinationPlaylists = state.destinationPlaylists ?? []
  const sourceTracks = state.sourceTracks ?? {}
  const pageSize = state.pageSize ?? 50
  let created = 0
  const addedTracks: Record<string, string[]> = {}
  const library: string[] = []

  const executor = {
    listDestinationPlaylists: vi.fn(async (): Promise<PlaylistSummary[]> => destinationPlaylists),
    getSourcePlaylistTracks: vi.fn(
      async (id: string, offset: number): Promise<Page<PlaylistTrack>> => {
        const all = sourceTracks[id] ?? []
        const items = all.slice(offset, offset + pageSize)
        const next = offset + pageSize
        return { items, nextOffset: next < all.length ? next : null, total: all.length }
      },
    ),
    createDestinationPlaylist: vi.fn(async (_draft: PlaylistDraft): Promise<CreatedPlaylist> => {
      created += 1
      const id = `dest-${created}`
      addedTracks[id] = []
      return { id, uri: `spotify:playlist:${id}` }
    }),
    addTracksToDestinationPlaylist: vi.fn(
      async (id: string, uris: readonly string[]): Promise<BatchResult> => {
        addedTracks[id]?.push(...uris)
        return { succeeded: [...uris], failed: [] }
      },
    ),
    copyPlaylistCover: vi.fn(async (): Promise<CoverCopyResult> => 'copied'),
    saveToDestinationLibrary: vi.fn(async (uris: readonly string[]): Promise<BatchResult> => {
      library.push(...uris)
      return { succeeded: [...uris], failed: [] }
    }),
  } satisfies TransferExecutor

  return { executor, addedTracks, library }
}
