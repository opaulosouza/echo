import { memo } from 'react'
import { Check } from 'lucide-react'
import type { PlaylistSummary } from '@/core/domain/library'
import { isCopyable } from '@/core/domain/library'
import { cn } from '@/components/ui/cn'
import { plural } from '../format'
import { Cover } from './cover'

interface PlaylistTileProps {
  playlist: PlaylistSummary
  selected: boolean
  onToggle: (id: string) => void
}

export const PlaylistTile = memo(function PlaylistTile({
  playlist,
  selected,
  onToggle,
}: PlaylistTileProps) {
  const meta = isCopyable(playlist)
    ? `${plural(playlist.trackCount, 'track')} · copy`
    : `by ${playlist.ownerName} · follow`
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={() => onToggle(playlist.id)}
      className={cn(
        'tile flex cursor-pointer flex-col gap-2.5 border-0 bg-transparent p-0 text-left text-white',
        !selected && 'opacity-40',
      )}
    >
      <span className="relative block">
        <Cover
          seed={playlist.id}
          name={playlist.name}
          imageUrl={playlist.imageUrl}
          sizes="(max-width: 640px) 45vw, 200px"
          className="aspect-square rounded-[14px]"
          letterClassName="left-3 -bottom-3.5 text-[110px] text-white/16"
        />
        <span
          className={cn(
            'absolute top-2.5 right-2.5 flex size-7 items-center justify-center rounded-full transition-colors duration-200',
            selected ? 'bg-accent' : 'bg-white/18',
          )}
        >
          {selected && <Check aria-hidden="true" className="pop size-4" strokeWidth={3} />}
        </span>
      </span>
      <span className="min-w-0">
        <span className="block truncate text-[15px] font-semibold">{playlist.name}</span>
        <span className="block truncate text-[13px] text-muted">{meta}</span>
      </span>
    </button>
  )
})
