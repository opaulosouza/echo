import type { ErrorCode } from '../domain/errors'

export type TransferStatus = 'completed' | 'completed_with_errors' | 'cancelled' | 'failed'

export interface FailedPlaylist {
  name: string
  reason: string
}

export interface SaveCounts {
  saved: number
  failed: number
}

export interface TransferReport {
  status: TransferStatus
  error: { code: ErrorCode | 'UNKNOWN'; message: string } | null
  playlists: {
    created: number
    followed: number
    skipped: string[]
    failed: FailedPlaylist[]
  }
  tracks: { added: number; failed: number; localSkipped: number }
  covers: { copied: number; skipped: number; failed: number }
  likedTracks: SaveCounts
  albums: SaveCounts
  artists: SaveCounts
  startedAt: number
  finishedAt: number
}

export function emptyReport(startedAt: number): TransferReport {
  return {
    status: 'completed',
    error: null,
    playlists: { created: 0, followed: 0, skipped: [], failed: [] },
    tracks: { added: 0, failed: 0, localSkipped: 0 },
    covers: { copied: 0, skipped: 0, failed: 0 },
    likedTracks: { saved: 0, failed: 0 },
    albums: { saved: 0, failed: 0 },
    artists: { saved: 0, failed: 0 },
    startedAt,
    finishedAt: startedAt,
  }
}

export function hasFailures(report: TransferReport): boolean {
  return (
    report.playlists.failed.length > 0 ||
    report.tracks.failed > 0 ||
    report.covers.failed > 0 ||
    report.likedTracks.failed > 0 ||
    report.albums.failed > 0 ||
    report.artists.failed > 0
  )
}
