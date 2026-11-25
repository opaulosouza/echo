'use client'

import { useCallback, useMemo, useState } from 'react'
import { Check, Plus } from 'lucide-react'
import type { SourceLibrary } from '@/core/domain/library'
import { Button } from '@/components/ui/button'
import { cn } from '@/components/ui/cn'
import { Segmented } from '@/components/ui/segmented'
import { NoticeBanner } from '../components/notice-banner'
import { PlaylistTile } from '../components/playlist-tile'
import { formatNumber, plural } from '../format'
import type { Notice } from '../messages'
import type { PlaylistFilter, WizardSelection } from '../selection'
import { countSelected, filterPlaylists } from '../selection'

interface ChooseScreenProps {
  library: SourceLibrary
  selection: WizardSelection
  notice: Notice | null
  onChange: (selection: WizardSelection) => void
  onBack: () => void
  onStart: () => void
}

type LibraryKey = 'likedTracks' | 'savedAlbums' | 'followedArtists'

const filters = [
  { value: 'all', label: 'All' },
  { value: 'mine', label: 'Mine' },
  { value: 'following', label: 'Following' },
] as const

export function ChooseScreen({
  library,
  selection,
  notice,
  onChange,
  onBack,
  onStart,
}: ChooseScreenProps) {
  const [filter, setFilter] = useState<PlaylistFilter>('all')
  const visible = useMemo(() => filterPlaylists(library.playlists, filter), [library, filter])
  const counts = countSelected(library, selection)

  const chips: Array<{ key: LibraryKey; label: string; count: number }> = [
    { key: 'likedTracks', label: 'Liked songs', count: library.likedTracks.length },
    { key: 'savedAlbums', label: 'Albums', count: library.savedAlbums.length },
    { key: 'followedArtists', label: 'Artists', count: library.followedArtists.length },
  ]

  const togglePlaylist = useCallback(
    (id: string) => {
      const excluded = new Set(selection.excludedPlaylistIds)
      if (excluded.has(id)) excluded.delete(id)
      else excluded.add(id)
      onChange({ ...selection, excludedPlaylistIds: excluded })
    },
    [selection, onChange],
  )

  const summary = [
    `${plural(counts.copy, 'playlist')} to copy`,
    `${formatNumber(counts.follow)} to follow`,
    ...chips
      .filter((chip) => selection[chip.key] && chip.count > 0)
      .map((chip) => `${formatNumber(chip.count)} ${chip.label.toLowerCase()}`),
  ].join(' · ')

  const nothingSelected =
    counts.copy + counts.follow === 0 &&
    !chips.some((chip) => selection[chip.key] && chip.count > 0)

  return (
    <>
      <main className="mx-auto flex w-full max-w-[1320px] flex-1 flex-col gap-10 px-5 pt-6 pb-14 sm:px-8">
        <div className="rise flex flex-wrap items-end justify-between gap-8">
          <h1
            data-screen-title
            tabIndex={-1}
            className="m-0 font-display text-[clamp(64px,8vw,120px)] leading-[0.88] font-normal uppercase outline-none"
          >
            Pick your
            <br />
            <span className="text-accent">music.</span>
          </h1>
          <div className="flex flex-wrap gap-2.5">
            {chips.map((chip) => {
              const on = selection[chip.key] && chip.count > 0
              const Icon = on ? Check : Plus
              return (
                <button
                  key={chip.key}
                  type="button"
                  aria-pressed={on}
                  disabled={chip.count === 0}
                  onClick={() => onChange({ ...selection, [chip.key]: !selection[chip.key] })}
                  className={cn(
                    'tile inline-flex cursor-pointer items-center gap-2.5 rounded-full border px-5 py-3 text-white transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-40',
                    on ? 'border-accent bg-accent' : 'border-line-strong bg-transparent',
                  )}
                >
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <Icon aria-hidden="true" className="size-4" strokeWidth={3} />
                    {chip.label}
                  </span>
                  <span className="text-[13px] opacity-80">{formatNumber(chip.count)}</span>
                </button>
              )
            })}
          </div>
        </div>

        {notice && <NoticeBanner notice={notice} />}

        <div className="rise flex flex-col gap-[18px] [--i:1]">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <Segmented
              label="Show playlists"
              value={filter}
              options={filters}
              onChange={setFilter}
            />
            <span className="text-sm text-muted">
              Showing {formatNumber(visible.length)} of{' '}
              {plural(library.playlists.length, 'playlist')} · tap to include or skip
            </span>
          </div>

          <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted">
            <OptionToggle
              checked={selection.skipExistingPlaylists}
              onChange={(checked) => onChange({ ...selection, skipExistingPlaylists: checked })}
              label="Skip playlists that already exist"
            />
            <OptionToggle
              checked={selection.copyCovers}
              onChange={(checked) => onChange({ ...selection, copyCovers: checked })}
              label="Copy custom covers"
            />
          </div>

          {visible.length === 0 ? (
            <p className="m-0 py-16 text-center text-muted">
              {library.playlists.length === 0
                ? 'No playlists on this account. Liked songs, albums and artists can still come along.'
                : 'No playlists in this view.'}
            </p>
          ) : (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-[22px] sm:grid-cols-[repeat(auto-fill,minmax(168px,1fr))]">
              {visible.map((playlist) => (
                <PlaylistTile
                  key={playlist.id}
                  playlist={playlist}
                  selected={!selection.excludedPlaylistIds.has(playlist.id)}
                  onToggle={togglePlaylist}
                />
              ))}
            </div>
          )}
        </div>
      </main>

      <div className="sticky bottom-0 z-10 bg-accent">
        <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-5 px-5 py-[18px] sm:px-8">
          <p className="m-0 text-[15px]" aria-live="polite">
            {summary}
          </p>
          <div className="flex items-center gap-2">
            <Button variant="quiet" className="px-4" onClick={onBack}>
              Back
            </Button>
            <Button
              arrow
              variant="light"
              className="px-7"
              disabled={nothingSelected}
              onClick={onStart}
            >
              Start transfer
            </Button>
          </div>
        </div>
      </div>
    </>
  )
}

function OptionToggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean
  onChange: (checked: boolean) => void
  label: string
}) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2.5 select-none hover:text-white">
      <input
        type="checkbox"
        className="peer sr-only"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span
        aria-hidden="true"
        className={cn(
          'flex size-[18px] items-center justify-center rounded-md border transition-colors duration-200 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-white',
          checked ? 'border-accent bg-accent text-white' : 'border-line-strong',
        )}
      >
        {checked && <Check className="pop size-3" strokeWidth={3.5} />}
      </span>
      {label}
    </label>
  )
}
