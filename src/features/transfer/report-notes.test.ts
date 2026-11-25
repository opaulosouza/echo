import { describe, expect, it } from 'vitest'
import { emptyReport } from '@/core/transfer/transfer-report'
import { reportNotes } from './screens/done-screen'

describe('reportNotes', () => {
  it('summarises follows, skips and failures', () => {
    const report = emptyReport(0)
    report.playlists.followed = 2
    report.playlists.skipped = ['Gym rotation']
    report.tracks.localSkipped = 3
    report.tracks.failed = 1
    report.playlists.failed = [{ name: 'Mix', reason: 'x' }]
    report.albums.failed = 2
    expect(reportNotes(report)).toBe(
      'Followed 2 playlists by other people · Skipped 1 playlist that already existed · Skipped 3 local files · Could not copy 1 playlist: Mix · 1 track no longer on Spotify · Could not save 2 items',
    )
  })

  it('falls back to the number of tracks added', () => {
    const report = emptyReport(0)
    report.tracks.added = 1204
    expect(reportNotes(report)).toBe('1,204 tracks added to your playlists')
  })
})
