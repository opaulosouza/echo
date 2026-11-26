'use client'

import type { CSSProperties } from 'react'
import { Check } from 'lucide-react'
import type { PlaylistSummary } from '@/core/domain/library'
import type { TransferPlan } from '@/core/transfer/transfer-plan'
import type { TransferStage } from '@/core/transfer/transfer-runner'
import { cn } from '@/components/ui/cn'
import { EchoLoader } from '@/components/ui/echo-loader'
import { Marquee } from '@/components/ui/marquee'
import { RollingNumber } from '@/components/ui/rolling-number'
import { Cover } from '../components/cover'
import { formatNumber } from '../format'
import type { TransferProgress } from '../use-transfer'
import { useAnimatedNumber } from '../use-animated-number'

type VisibleStage = Exclude<TransferStage, 'preparing' | 'done'>

const WAVE_BARS = Array.from({ length: 56 }, (_, index) => {
  const value = Math.abs(Math.sin(index * 0.55) * Math.cos(index * 0.17)) * 0.85 + 0.15
  return {
    height: Math.round(value * 100),
    duration: Number((1.1 + ((index * 7) % 11) / 10).toFixed(2)),
    delay: Number((-((index * 13) % 17) / 10).toFixed(2)),
  }
})

const stageOrder: TransferStage[] = [
  'preparing',
  'playlists',
  'following',
  'liked',
  'albums',
  'artists',
  'done',
]

const stageLabels: Record<VisibleStage, string> = {
  playlists: 'Your playlists',
  following: 'Followed playlists',
  liked: 'Liked songs',
  albums: 'Albums',
  artists: 'Artists',
}

const stageVerbs: Record<VisibleStage, string> = {
  playlists: 'Copying your playlists',
  following: 'Following playlists',
  liked: 'Copying liked songs',
  albums: 'Saving albums',
  artists: 'Following artists',
}

export function stagesInPlan(plan: TransferPlan): VisibleStage[] {
  const stages: VisibleStage[] = []
  if (plan.playlistsToCopy.length > 0) stages.push('playlists')
  if (plan.playlistsToFollow.length > 0) stages.push('following')
  if (plan.likedTrackUris.length > 0) stages.push('liked')
  if (plan.albumUris.length > 0) stages.push('albums')
  if (plan.artistUris.length > 0) stages.push('artists')
  return stages
}

function currentLabel(progress: TransferProgress | null): string {
  if (!progress || progress.stage === 'preparing') return 'Getting ready…'
  if (progress.waitingSeconds !== null) {
    return `Spotify asked us to slow down. Resuming in ${progress.waitingSeconds}s`
  }
  if (progress.stage === 'done') return 'Finishing up…'
  return `${stageVerbs[progress.stage]}: ${formatNumber(progress.stageCompleted)} of ${formatNumber(progress.stageTotal)}`
}

interface TransferScreenProps {
  plan: TransferPlan
  progress: TransferProgress | null
}

export function TransferScreen({ plan, progress }: TransferScreenProps) {
  const ratio =
    progress && progress.totalUnits > 0 ? progress.completedUnits / progress.totalUnits : 0
  const finished = progress?.stage === 'done'
  const smooth = useAnimatedNumber(finished ? 1 : ratio, 260)
  const percent = Math.min(100, Math.floor(smooth * 100 + 0.0001))
  const currentIndex = stageOrder.indexOf(progress?.stage ?? 'preparing')
  const label = currentLabel(progress)
  const labelKey = progress?.waitingSeconds != null ? 'waiting' : (progress?.stage ?? 'preparing')
  const waiting = progress?.waitingSeconds != null
  const lit = Math.round(smooth * WAVE_BARS.length)

  return (
    <>
      <main className="mx-auto flex w-full max-w-[1320px] flex-1 flex-col gap-9 px-5 pt-4 pb-10 sm:px-8">
        <div className="rise flex flex-col gap-2.5">
          <RollingNumber
            value={`${percent}%`}
            className="font-display text-[clamp(120px,21vw,300px)]"
          />
          <h1
            data-screen-title
            tabIndex={-1}
            className="m-0 min-h-7 text-lg font-normal tabular-nums outline-none"
          >
            <span key={labelKey} className="label-in block">
              {label}
            </span>
          </h1>
          <p role="status" className="sr-only">
            {progress && progress.stage in stageLabels
              ? `${stageLabels[progress.stage as VisibleStage]} in progress`
              : finished
                ? 'Transfer finished'
                : 'Preparing transfer'}
          </p>
        </div>

        <div
          role="progressbar"
          aria-label="Transfer progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          className={cn(
            'rise flex h-[120px] items-center justify-between [--i:1] md:h-[170px]',
            waiting && 'wave-paused',
          )}
        >
          {WAVE_BARS.map((bar, index) => (
            <span
              key={index}
              className={cn(
                'wave-bar w-[3px] flex-none rounded-[4px] bg-white transition-opacity duration-500 ease-(--ease-out) md:w-1',
                index < lit || index === lit ? 'opacity-100' : 'opacity-25',
              )}
              style={
                {
                  height: `${bar.height}%`,
                  '--wave-duration': `${bar.duration}s`,
                  '--wave-delay': `${bar.delay}s`,
                } as CSSProperties
              }
            />
          ))}
        </div>

        <ul className="rise m-0 flex list-none flex-wrap gap-2.5 p-0 [--i:3]">
          {stagesInPlan(plan).map((stage) => {
            const index = stageOrder.indexOf(stage)
            const state = index < currentIndex ? 'done' : index === currentIndex ? 'now' : 'next'
            const stageRatio =
              state === 'now' && progress && progress.stageTotal > 0
                ? Math.min(1, progress.stageCompleted / progress.stageTotal)
                : 0
            return (
              <li
                key={stage}
                className={cn(
                  'relative inline-flex items-center gap-2.5 overflow-hidden rounded-full border px-4 py-2.5 text-sm font-semibold transition-[background-color,color,border-color] duration-500 ease-(--ease-out)',
                  state === 'done' && 'border-white bg-white text-accent',
                  state === 'now' && 'border-white/45 bg-transparent text-white',
                  state === 'next' && 'border-white/45 bg-transparent text-white',
                )}
              >
                {state === 'now' && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 bg-black/22 transition-transform duration-500 ease-(--ease-out)"
                    style={{ transform: `translateX(${(stageRatio - 1) * 100}%)` }}
                  />
                )}
                {state === 'now' && (
                  <EchoLoader height={14} barWidth={3} gap={2} className="relative" />
                )}
                {state === 'done' && (
                  <Check aria-hidden="true" className="pop size-4" strokeWidth={3} />
                )}
                <span className="relative">{stageLabels[stage]}</span>
                <span className="sr-only">
                  {state === 'done' ? ', done' : state === 'now' ? ', in progress' : ', up next'}
                </span>
              </li>
            )
          })}
        </ul>
      </main>

      <Conveyor playlists={[...plan.playlistsToCopy, ...plan.playlistsToFollow]} />
    </>
  )
}

function Conveyor({ playlists }: { playlists: readonly PlaylistSummary[] }) {
  if (playlists.length === 0) return null
  const items: PlaylistSummary[] = []
  while (items.length < 12) items.push(...playlists.slice(0, 24))
  return (
    <Marquee
      durationSeconds={Math.max(18, items.length * 1.5)}
      className="[mask-image:linear-gradient(90deg,transparent,#000_12%,#000_88%,transparent)] pt-2 pb-12"
    >
      <div className="flex gap-[18px] pr-[18px]">
        {items.map((playlist, index) => (
          <Cover
            key={`${playlist.id}-${index}`}
            seed={playlist.id}
            name={playlist.name}
            imageUrl={playlist.imageUrl}
            sizes="120px"
            className="size-[120px] flex-none rounded-xl"
            letterClassName="left-2 -bottom-2.5 text-[80px] text-white/18"
          />
        ))}
      </div>
    </Marquee>
  )
}
