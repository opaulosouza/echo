'use client'

import { Check } from 'lucide-react'
import type { PlaylistSummary } from '@/core/domain/library'
import type { TransferPlan } from '@/core/transfer/transfer-plan'
import type { TransferStage } from '@/core/transfer/transfer-runner'
import { cn } from '@/components/ui/cn'
import { EchoLoader } from '@/components/ui/echo-loader'
import { Marquee } from '@/components/ui/marquee'
import { Cover } from '../components/cover'
import { formatNumber } from '../format'
import type { TransferProgress } from '../use-transfer'
import { useAnimatedNumber } from '../use-animated-number'

type VisibleStage = Exclude<TransferStage, 'preparing' | 'done'>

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

  return (
    <>
      <main className="mx-auto flex w-full max-w-[1320px] flex-1 flex-col gap-9 px-5 pt-4 pb-10 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-8">
          <div className="rise flex flex-col gap-2.5">
            <span
              aria-hidden="true"
              className="font-display text-[clamp(120px,21vw,300px)] leading-[0.82] tabular-nums"
            >
              {percent}%
            </span>
            <h1 data-screen-title tabIndex={-1} className="m-0 text-lg font-normal outline-none">
              {label}
            </h1>
            <p role="status" className="sr-only">
              {progress && progress.stage in stageLabels
                ? `${stageLabels[progress.stage as VisibleStage]} in progress`
                : finished
                  ? 'Transfer finished'
                  : 'Preparing transfer'}
            </p>
          </div>
          <EchoLoader height={150} barWidth={18} gap={12} className="rise mb-[18px] [--i:1]" />
        </div>

        <div
          role="progressbar"
          aria-label="Transfer progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          className="rise h-3.5 overflow-hidden rounded-full bg-black/22 [--i:2]"
        >
          <div
            className="h-full origin-left rounded-full bg-white will-change-transform"
            style={{ transform: `scaleX(${smooth})` }}
          />
        </div>

        <ul className="rise m-0 flex list-none flex-wrap gap-2.5 p-0 [--i:3]">
          {stagesInPlan(plan).map((stage) => {
            const index = stageOrder.indexOf(stage)
            const state = index < currentIndex ? 'done' : index === currentIndex ? 'now' : 'next'
            return (
              <li
                key={stage}
                className={cn(
                  'inline-flex items-center gap-2.5 rounded-full border px-4 py-2.5 text-sm font-semibold transition-[background-color,color,border-color] duration-500 ease-(--ease-out)',
                  state === 'done' && 'border-white bg-white text-accent',
                  state === 'now' && 'border-transparent bg-black/22 text-white',
                  state === 'next' && 'border-white/45 bg-transparent text-white',
                )}
              >
                {state === 'now' && <EchoLoader height={14} barWidth={3} gap={2} />}
                {state === 'done' && (
                  <Check aria-hidden="true" className="pop size-4" strokeWidth={3} />
                )}
                {stageLabels[stage]}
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
