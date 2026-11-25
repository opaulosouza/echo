import { AppError, errorMessage, isAppError, isFatalError } from '../domain/errors'
import type { BatchResult, PlaylistSummary } from '../domain/library'
import { chunk } from '../utils/chunk'
import type { Sleep } from '../utils/sleep'
import { sleep as defaultSleep } from '../utils/sleep'
import { normalizeName } from '../utils/text'
import {
  DEFAULT_RATE_LIMIT_WAIT_SECONDS,
  LIBRARY_BATCH_SIZE,
  MAX_CLIENT_RATE_LIMIT_WAIT_SECONDS,
  MAX_RATE_LIMIT_RETRIES,
  PLAYLIST_ITEMS_BATCH_SIZE,
} from './limits'
import type { TransferExecutor } from './transfer-executor'
import type { TransferPlan } from './transfer-plan'
import { playlistUnits, toPlaylistDraft } from './transfer-plan'
import type { SaveCounts, TransferReport } from './transfer-report'
import { emptyReport, hasFailures } from './transfer-report'

export type TransferStage =
  'preparing' | 'playlists' | 'following' | 'liked' | 'albums' | 'artists' | 'done'

export type LogLevel = 'info' | 'success' | 'warning' | 'error'

export type TransferEvent =
  | { type: 'log'; level: LogLevel; message: string; at: number }
  | {
      type: 'progress'
      stage: TransferStage
      completedUnits: number
      totalUnits: number
      stageCompleted: number
      stageTotal: number
    }
  | { type: 'waiting'; seconds: number }

export interface TransferRunnerOptions {
  executor: TransferExecutor
  signal?: AbortSignal
  sleep?: Sleep
  now?: () => number
  onEvent?: (event: TransferEvent) => void
  maxRateLimitWaitSeconds?: number
}

interface DestinationIndex {
  names: Set<string>
  playlistIds: Set<string>
}

export class TransferRunner {
  private readonly executor: TransferExecutor
  private readonly signal: AbortSignal | undefined
  private readonly sleep: Sleep
  private readonly now: () => number
  private readonly onEvent: (event: TransferEvent) => void
  private readonly maxRateLimitWaitSeconds: number
  private completedUnits = 0
  private totalUnits = 0
  private stage: TransferStage = 'preparing'
  private stageCompleted = 0
  private stageTotal = 0

  constructor(options: TransferRunnerOptions) {
    this.executor = options.executor
    this.signal = options.signal
    this.sleep = options.sleep ?? defaultSleep
    this.now = options.now ?? Date.now
    this.onEvent = options.onEvent ?? (() => undefined)
    this.maxRateLimitWaitSeconds =
      options.maxRateLimitWaitSeconds ?? MAX_CLIENT_RATE_LIMIT_WAIT_SECONDS
  }

  async run(plan: TransferPlan): Promise<TransferReport> {
    const report = emptyReport(this.now())
    this.completedUnits = 0
    this.totalUnits = plan.totalUnits

    try {
      this.enterStage('preparing')
      const destination = plan.skipExistingPlaylists
        ? await this.indexDestination()
        : { names: new Set<string>(), playlistIds: new Set<string>() }

      if (plan.playlistsToCopy.length > 0) {
        this.enterStage('playlists', plan.playlistsToCopy.length)
        for (const playlist of plan.playlistsToCopy) {
          await this.copyPlaylist(playlist, plan, destination, report)
        }
      }

      if (plan.playlistsToFollow.length > 0) {
        this.enterStage('following', plan.playlistsToFollow.length)
        await this.followPlaylists(plan.playlistsToFollow, destination, report)
      }

      if (plan.likedTrackUris.length > 0) {
        this.enterStage('liked', plan.likedTrackUris.length)
        this.log('info', `Saving ${plan.likedTrackUris.length} liked songs, oldest first`)
        await this.saveInBatches(plan.likedTrackUris, report.likedTracks, 'liked songs')
      }

      if (plan.albumUris.length > 0) {
        this.enterStage('albums', plan.albumUris.length)
        this.log('info', `Saving ${plan.albumUris.length} albums, oldest first`)
        await this.saveInBatches(plan.albumUris, report.albums, 'albums')
      }

      if (plan.artistUris.length > 0) {
        this.enterStage('artists', plan.artistUris.length)
        this.log('info', `Following ${plan.artistUris.length} artists`)
        await this.saveInBatches(plan.artistUris, report.artists, 'artists')
      }

      report.status = hasFailures(report) ? 'completed_with_errors' : 'completed'
      this.log(
        report.status === 'completed' ? 'success' : 'warning',
        report.status === 'completed' ? 'Transfer finished' : 'Transfer finished with some errors',
      )
    } catch (error) {
      this.finishWithError(error, report)
    }

    report.finishedAt = this.now()
    this.enterStage('done')
    return report
  }

  private finishWithError(error: unknown, report: TransferReport) {
    if (this.signal?.aborted || isAppError(error, 'ABORTED')) {
      report.status = 'cancelled'
      report.error = { code: 'ABORTED', message: 'Transfer cancelled' }
      this.log('warning', 'Transfer cancelled. Everything copied so far stays on the destination.')
      return
    }
    report.status = 'failed'
    report.error = {
      code: isAppError(error) ? error.code : 'UNKNOWN',
      message: errorMessage(error),
    }
    this.log('error', `Transfer stopped: ${errorMessage(error)}`)
  }

  private async indexDestination(): Promise<DestinationIndex> {
    this.log('info', 'Checking playlists that already exist on the destination')
    const playlists = await this.call(() => this.executor.listDestinationPlaylists(this.signal))
    return {
      names: new Set(
        playlists.filter((p) => p.ownership !== 'followed').map((p) => normalizeName(p.name)),
      ),
      playlistIds: new Set(playlists.map((p) => p.id)),
    }
  }

  private async copyPlaylist(
    playlist: PlaylistSummary,
    plan: TransferPlan,
    destination: DestinationIndex,
    report: TransferReport,
  ) {
    const draft = toPlaylistDraft(playlist)
    const units = playlistUnits(playlist)
    const unitsBefore = this.completedUnits

    if (plan.skipExistingPlaylists && destination.names.has(normalizeName(draft.name))) {
      report.playlists.skipped.push(draft.name)
      this.log('info', `Skipped "${draft.name}": a playlist with this name already exists`)
      this.advance(units, 1)
      return
    }

    try {
      const trackUris = await this.readPlaylistTracks(playlist, report)
      const created = await this.call(() =>
        this.executor.createDestinationPlaylist(draft, this.signal),
      )
      report.playlists.created += 1
      this.advance(1)

      for (const batch of chunk(trackUris, PLAYLIST_ITEMS_BATCH_SIZE)) {
        const result = await this.saveBatch(batch, () =>
          this.executor.addTracksToDestinationPlaylist(created.id, batch, this.signal),
        )
        report.tracks.added += result.succeeded.length
        report.tracks.failed += result.failed.length
        if (result.failed.length > 0) {
          this.log(
            'warning',
            `${result.failed.length} tracks could not be added to "${draft.name}"`,
          )
        }
        this.advance(batch.length)
      }

      if (plan.copyCovers) await this.copyCover(playlist, created.id, report)

      this.log('success', `Copied "${draft.name}" (${trackUris.length} tracks)`)
    } catch (error) {
      if (this.mustStop(error)) throw error
      report.playlists.failed.push({ name: draft.name, reason: errorMessage(error) })
      this.log('error', `Could not copy "${draft.name}": ${errorMessage(error)}`)
    }

    this.completedUnits = Math.min(this.totalUnits, unitsBefore + units)
    this.stageCompleted += 1
    this.emitProgress()
  }

  private async readPlaylistTracks(
    playlist: PlaylistSummary,
    report: TransferReport,
  ): Promise<string[]> {
    const uris: string[] = []
    let offset: number | null = 0
    while (offset !== null) {
      const currentOffset: number = offset
      const page = await this.call(() =>
        this.executor.getSourcePlaylistTracks(playlist.id, currentOffset, this.signal),
      )
      for (const track of page.items) {
        if (track.isLocal) report.tracks.localSkipped += 1
        else uris.push(track.uri)
      }
      offset = page.nextOffset
    }
    return uris
  }

  private async copyCover(
    playlist: PlaylistSummary,
    destinationId: string,
    report: TransferReport,
  ) {
    if (!playlist.hasCustomCover) {
      report.covers.skipped += 1
      return
    }
    try {
      const result = await this.call(() =>
        this.executor.copyPlaylistCover(playlist.id, destinationId, this.signal),
      )
      report.covers[result] += 1
    } catch (error) {
      if (this.mustStop(error)) throw error
      report.covers.failed += 1
      this.log('warning', `Cover of "${playlist.name}" not copied: ${errorMessage(error)}`)
    }
  }

  private async followPlaylists(
    playlists: readonly PlaylistSummary[],
    destination: DestinationIndex,
    report: TransferReport,
  ) {
    const toFollow: PlaylistSummary[] = []
    for (const playlist of playlists) {
      if (destination.playlistIds.has(playlist.id)) {
        report.playlists.skipped.push(playlist.name)
        this.log('info', `Skipped "${playlist.name}": already followed on the destination`)
        this.advance(1, 1)
      } else {
        toFollow.push(playlist)
      }
    }
    if (toFollow.length === 0) return

    this.log('info', `Following ${toFollow.length} playlists made by other people`)
    const nameByUri = new Map(toFollow.map((playlist) => [playlist.uri, playlist.name]))
    for (const batch of chunk([...nameByUri.keys()], LIBRARY_BATCH_SIZE)) {
      const result = await this.saveBatch(batch, () =>
        this.executor.saveToDestinationLibrary(batch, this.signal),
      )
      report.playlists.followed += result.succeeded.length
      for (const uri of result.failed) {
        const name = nameByUri.get(uri) ?? uri
        report.playlists.failed.push({ name, reason: 'Spotify refused to follow this playlist' })
        this.log('error', `Could not follow "${name}"`)
      }
      this.advance(batch.length, batch.length)
    }
  }

  private async saveInBatches(uris: readonly string[], counts: SaveCounts, label: string) {
    for (const batch of chunk(uris, LIBRARY_BATCH_SIZE)) {
      const result = await this.saveBatch(batch, () =>
        this.executor.saveToDestinationLibrary(batch, this.signal),
      )
      counts.saved += result.succeeded.length
      counts.failed += result.failed.length
      if (result.failed.length > 0) {
        this.log('warning', `${result.failed.length} ${label} could not be saved`)
      }
      this.advance(batch.length, batch.length)
    }
  }

  private async saveBatch(
    batch: readonly string[],
    operation: () => Promise<BatchResult>,
  ): Promise<BatchResult> {
    try {
      return await this.call(operation)
    } catch (error) {
      if (this.mustStop(error)) throw error
      this.log('error', `A batch of ${batch.length} items failed: ${errorMessage(error)}`)
      return { succeeded: [], failed: [...batch] }
    }
  }

  private async call<T>(operation: () => Promise<T>): Promise<T> {
    for (let attempt = 1; ; attempt += 1) {
      this.throwIfAborted()
      try {
        return await operation()
      } catch (error) {
        this.throwIfAborted()
        if (!isAppError(error, 'RATE_LIMITED')) throw error
        const waitSeconds = error.retryAfterSeconds ?? DEFAULT_RATE_LIMIT_WAIT_SECONDS
        if (waitSeconds > this.maxRateLimitWaitSeconds) {
          throw new AppError(
            'RATE_LIMITED',
            `Spotify asked us to pause for ${formatWait(waitSeconds)}. Try again later; playlists already copied will stay on the destination.`,
            { retryAfterSeconds: waitSeconds },
          )
        }
        if (attempt > MAX_RATE_LIMIT_RETRIES) throw error
        this.log('warning', `Spotify rate limit reached, waiting ${formatWait(waitSeconds)}`)
        this.onEvent({ type: 'waiting', seconds: waitSeconds })
        await this.sleep(waitSeconds * 1000, this.signal)
      }
    }
  }

  private mustStop(error: unknown): boolean {
    return Boolean(this.signal?.aborted) || isFatalError(error) || isAppError(error, 'RATE_LIMITED')
  }

  private throwIfAborted() {
    if (this.signal?.aborted) throw new AppError('ABORTED', 'Transfer cancelled')
  }

  private enterStage(stage: TransferStage, stageTotal = 0) {
    this.stage = stage
    this.stageCompleted = 0
    this.stageTotal = stageTotal
    this.emitProgress()
  }

  private advance(units: number, stageItems = 0) {
    this.completedUnits = Math.min(this.totalUnits, this.completedUnits + units)
    this.stageCompleted = Math.min(this.stageTotal, this.stageCompleted + stageItems)
    this.emitProgress()
  }

  private emitProgress() {
    this.onEvent({
      type: 'progress',
      stage: this.stage,
      completedUnits: this.completedUnits,
      totalUnits: this.totalUnits,
      stageCompleted: this.stageCompleted,
      stageTotal: this.stageTotal,
    })
  }

  private log(level: LogLevel, message: string) {
    this.onEvent({ type: 'log', level, message, at: this.now() })
  }
}

export function formatWait(seconds: number): string {
  if (seconds < 90) return `${Math.ceil(seconds)}s`
  const minutes = Math.ceil(seconds / 60)
  if (minutes < 90) return `${minutes} minutes`
  return `${Math.round(minutes / 60)} hours`
}
