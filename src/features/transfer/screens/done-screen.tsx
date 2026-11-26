'use client'

import type { TransferReport } from '@/core/transfer/transfer-report'
import { Button, ButtonAnchor } from '@/components/ui/button'
import { RollingNumber } from '@/components/ui/rolling-number'
import { siteLinks } from '@/config/site'
import { formatNumber, plural } from '../format'

interface DoneScreenProps {
  report: TransferReport
  destinationName: string
  onRetry: () => void
  onHome: () => void
}

export function DoneScreen({ report, destinationName, onRetry, onHome }: DoneScreenProps) {
  const failed = report.status === 'failed'
  const stats = [
    { label: 'Playlists', value: report.playlists.created },
    { label: 'Liked songs', value: report.likedTracks.saved },
    { label: 'Albums', value: report.albums.saved },
    { label: 'Artists', value: report.artists.saved },
  ]

  return (
    <main className="mx-auto flex w-full max-w-[1320px] flex-col gap-12 px-5 py-[72px] sm:px-8">
      <div className="rise flex flex-col gap-4">
        <h1
          data-screen-title
          tabIndex={-1}
          className="m-0 font-display text-[clamp(120px,22vw,320px)] leading-[0.82] font-normal uppercase outline-none"
        >
          {failed ? 'Stopped.' : 'Done.'}
        </h1>
        {failed ? (
          <p className="m-0 max-w-[60ch] text-xl">
            {report.error?.message} Everything copied so far stays on{' '}
            <strong>{destinationName}</strong>.
          </p>
        ) : (
          <p className="m-0 text-xl">
            Your library now lives on <strong>{destinationName}</strong>. The old account
            wasn&apos;t touched.
          </p>
        )}
      </div>

      <dl className="rise m-0 grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] border-t-2 border-white [--i:1]">
        {stats.map((stat, index) => (
          <Stat
            key={stat.label}
            label={stat.label}
            value={stat.value}
            delayMs={250 + index * 110}
          />
        ))}
      </dl>

      <div className="rise flex flex-wrap items-center justify-between gap-6 [--i:2]">
        <p className="m-0 max-w-[70ch] text-[15px]">{reportNotes(report)}</p>
        <div className="flex flex-wrap gap-3">
          {failed ? (
            <Button arrow variant="light" size="lg" onClick={onRetry}>
              Try again
            </Button>
          ) : (
            <ButtonAnchor arrow href={siteLinks.spotify} variant="light" size="lg" className="lift">
              Open Spotify
            </ButtonAnchor>
          )}
          <Button variant="outline" size="lg" className="py-3.5" onClick={onHome}>
            Back to home
          </Button>
        </div>
      </div>
    </main>
  )
}

function Stat({ label, value, delayMs }: { label: string; value: number; delayMs: number }) {
  return (
    <div className="flex flex-col-reverse pt-6 pr-6">
      <dt className="font-heading text-base tracking-[0.06em] uppercase">{label}</dt>
      <dd className="m-0 font-display text-[80px] leading-none tabular-nums">
        <RollingNumber value={formatNumber(value)} startFromZero delayMs={delayMs} />
        <span className="sr-only">{formatNumber(value)}</span>
      </dd>
    </div>
  )
}

export function reportNotes(report: TransferReport): string {
  const notes: string[] = []
  if (report.playlists.followed > 0) {
    notes.push(`Followed ${plural(report.playlists.followed, 'playlist')} by other people`)
  }
  if (report.playlists.skipped.length > 0) {
    notes.push(
      `Skipped ${plural(report.playlists.skipped.length, 'playlist')} that already existed`,
    )
  }
  if (report.tracks.localSkipped > 0) {
    notes.push(`Skipped ${plural(report.tracks.localSkipped, 'local file')}`)
  }
  if (report.covers.copied > 0) {
    notes.push(`Copied ${plural(report.covers.copied, 'custom cover')}`)
  }
  if (report.playlists.failed.length > 0) {
    notes.push(
      `Could not copy ${plural(report.playlists.failed.length, 'playlist')}: ${report.playlists.failed
        .map((playlist) => playlist.name)
        .join(', ')}`,
    )
  }
  if (report.tracks.failed > 0) {
    notes.push(`${plural(report.tracks.failed, 'track')} no longer on Spotify`)
  }
  const otherFailures = report.likedTracks.failed + report.albums.failed + report.artists.failed
  if (otherFailures > 0) notes.push(`Could not save ${plural(otherFailures, 'item')}`)
  if (notes.length === 0)
    return `${formatNumber(report.tracks.added)} tracks added to your playlists`
  return notes.join(' · ')
}
