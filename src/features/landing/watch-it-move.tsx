import { ArrowRight } from 'lucide-react'
import { ButtonAnchor } from '@/components/ui/button'
import { cn } from '@/components/ui/cn'
import { Reveal } from '@/components/ui/reveal'
import { siteLinks } from '@/config/site'
import { previewRows } from './content'

const toneClass = { accent: 'text-accent', white: 'text-white', faint: 'text-faint' } as const

export function WatchItMove() {
  return (
    <section id="demo" className="bg-accent text-white">
      <div className="mx-auto flex max-w-[1320px] flex-wrap items-center gap-14 px-5 py-24 sm:px-8">
        <Reveal className="flex min-w-0 flex-[1_1_380px] flex-col gap-5">
          <h2 className="m-0 font-display text-[clamp(56px,7vw,96px)] leading-[0.92] font-normal uppercase">
            Watch it
            <br />
            move.
          </h2>
          <p className="m-0 max-w-[420px] text-[17px] leading-[1.6]">
            Live progress, a full report at the end, and duplicates skipped automatically. Log in
            with Spotify in seconds. We never store your data.
          </p>
          <ButtonAnchor
            arrow
            href={siteLinks.login}
            variant="ink"
            className="lift self-start px-[26px] py-[15px]"
          >
            Log in with Spotify
          </ButtonAnchor>
        </Reveal>

        <Reveal
          index={1}
          className="flex min-w-0 flex-[1_1_480px] flex-col gap-[18px] rounded-[28px] bg-ink p-7 text-white"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <PreviewAccount name="sara.old" label="From" />
            <ArrowRight aria-hidden="true" className="size-7 text-accent" strokeWidth={2.2} />
            <PreviewAccount name="sara.new" label="To" highlighted />
          </div>
          <div className="flex flex-col gap-2">
            <div className="flex justify-between font-heading text-base tracking-[0.04em] uppercase">
              <span>Transferring</span>
              <span className="text-accent">68%</span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-track">
              <div className="preview-bar h-full w-full origin-left bg-accent" />
            </div>
          </div>
          <ul className="m-0 list-none p-0">
            {previewRows.map((row) => (
              <li key={row.name} className="flex items-center gap-3 border-b border-divider py-2.5">
                <span
                  className="size-[38px] flex-none rounded-lg"
                  style={{ background: row.cover }}
                />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium">{row.name}</div>
                  <div className="text-xs text-faint">{row.meta}</div>
                </div>
                <span
                  className={cn(
                    'font-heading text-[13px] tracking-[0.05em] uppercase',
                    toneClass[row.tone],
                  )}
                >
                  {row.status}
                </span>
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  )
}

function PreviewAccount({
  name,
  label,
  highlighted = false,
}: {
  name: string
  label: string
  highlighted?: boolean
}) {
  return (
    <div className="flex items-center gap-2.5">
      <span
        className={cn(
          'inline-flex size-[38px] items-center justify-center rounded-full font-semibold',
          highlighted ? 'bg-accent text-white' : 'bg-chip',
        )}
        aria-hidden="true"
      >
        S
      </span>
      <div>
        <div className="text-sm font-semibold">{name}</div>
        <div className="text-xs text-faint">{label}</div>
      </div>
    </div>
  )
}
