import { EchoLoader } from '@/components/ui/echo-loader'
import { RollingNumber } from '@/components/ui/rolling-number'
import { formatNumber } from '../format'

export function LoadingScreen({ songsFound }: { songsFound: number | null }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-9 px-8 py-16 text-center">
      <EchoLoader height={160} barWidth={20} gap={14} className="rise" />
      <h1
        data-screen-title
        tabIndex={-1}
        className="rise m-0 font-display text-[clamp(56px,7vw,104px)] leading-[0.9] font-normal uppercase outline-none [--i:1]"
      >
        Reading your library
      </h1>
      <p
        role="status"
        className="rise m-0 flex items-center justify-center gap-2 font-heading text-[22px] tracking-[0.06em] uppercase tabular-nums [--i:2]"
      >
        {songsFound === null ? (
          'Looking through your playlists…'
        ) : (
          <>
            <RollingNumber
              value={formatNumber(songsFound)}
              startFromZero
              className="[margin-block:0]"
            />
            <span aria-hidden="true">songs found</span>
            <span className="sr-only">{formatNumber(songsFound)} songs found</span>
          </>
        )}
      </p>
    </main>
  )
}
