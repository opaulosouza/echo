import type { ReactNode } from 'react'
import { Check, Plus } from 'lucide-react'
import type { AccountRole, LibrarySummary } from '@/core/domain/library'
import { Avatar } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { cn } from '@/components/ui/cn'
import { EchoLoader } from '@/components/ui/echo-loader'
import type { AccountView } from '@/shared/contracts'
import { NoticeBanner } from '../components/notice-banner'
import { formatNumber, plural } from '../format'
import type { Notice } from '../messages'

interface ConnectScreenProps {
  source: AccountView | null
  destination: AccountView | null
  summaries: Partial<Record<AccountRole, LibrarySummary>>
  connecting: AccountRole | null
  loadingAccounts: boolean
  appKey: string | null
  onChangeKey: () => void
  notice: Notice | null
  onConnect: (role: AccountRole) => void
  onUseDemo: () => void
  onContinue: () => void
}

const dots = Array.from({ length: 40 }, (_, index) => 0.35 + (index % 4) * 0.2)

export function ConnectScreen({
  source,
  destination,
  summaries,
  connecting,
  loadingAccounts,
  appKey,
  onChangeKey,
  notice,
  onConnect,
  onUseDemo,
  onContinue,
}: ConnectScreenProps) {
  const ready = source !== null && destination !== null
  const sourceSummary = summaries.source
  const destinationSummary = summaries.destination

  return (
    <main className="mx-auto flex w-full max-w-[1320px] flex-col gap-14 px-5 pt-6 pb-16 sm:px-8">
      <h1
        data-screen-title
        tabIndex={-1}
        className="rise m-0 font-display text-[clamp(64px,10vw,156px)] leading-[0.88] font-normal uppercase outline-none"
      >
        Two accounts.
        <br />
        One library.
      </h1>

      {appKey && (
        <div className="rise -mt-6 inline-flex items-center gap-2.5 self-start rounded-full bg-black/20 py-1.5 pr-1.5 pl-3.5 text-[13px] [--i:1]">
          Your Spotify app
          <code className="font-mono">{appKey}</code>
          <button
            type="button"
            onClick={onChangeKey}
            className="press cursor-pointer rounded-full border border-white/60 px-3.5 py-1.5 font-semibold transition-colors hover:border-white"
          >
            Change key
          </button>
        </div>
      )}

      {notice && <NoticeBanner notice={notice} />}

      <div className="rise grid items-center gap-8 [--i:1] md:grid-cols-[minmax(0,1fr)_minmax(100px,0.55fr)_minmax(0,1fr)]">
        <AccountSlot label="From">
          {source ? (
            <ConnectedAccount
              account={source}
              grayscale
              detail={
                sourceSummary
                  ? `${plural(sourceSummary.playlists, 'playlist')} · ${formatNumber(sourceSummary.likedTracks)} liked songs`
                  : 'Reading your library…'
              }
            />
          ) : connecting === 'source' ? (
            <Waiting />
          ) : (
            <EmptyAccount
              title="Old account"
              detail="Sign in with the account you are leaving"
              busy={loadingAccounts}
              disabled={!appKey}
              onConnect={() => onConnect('source')}
            />
          )}
        </AccountSlot>

        <div className="h-2.5 overflow-hidden" aria-hidden="true">
          <div className={cn('flex w-[200%] gap-3.5', source && 'dots-flow')}>
            {dots.map((opacity, index) => (
              <span
                key={index}
                className="size-2 flex-none rounded-full bg-white transition-opacity duration-500"
                style={{ opacity: source ? opacity : opacity * 0.4 }}
              />
            ))}
          </div>
        </div>

        <AccountSlot label="To">
          {destination ? (
            <ConnectedAccount
              account={destination}
              border="border-ink"
              detail={
                destinationSummary
                  ? destinationSummary.playlists === 0 && destinationSummary.likedTracks === 0
                    ? 'Empty library · ready'
                    : `${plural(destinationSummary.playlists, 'playlist')} · ready`
                  : 'Checking library…'
              }
            />
          ) : connecting === 'destination' ? (
            <Waiting />
          ) : (
            <EmptyAccount
              title="New account"
              detail={
                source
                  ? 'Sign in with a different Spotify account'
                  : 'Connect the old account first'
              }
              busy={loadingAccounts}
              disabled={!source}
              onConnect={() => onConnect('destination')}
            />
          )}
        </AccountSlot>
      </div>

      <div className="rise flex flex-wrap items-center justify-between gap-6 border-t border-white/35 pt-7 [--i:2]">
        <div className="flex max-w-[60ch] flex-col gap-2 text-sm">
          <p className="m-0">
            Spotify says you are not registered for this app? Add that account in User Management on
            your Spotify app. Not the right account? Tap &quot;Not you?&quot; on Spotify&apos;s
            page.
          </p>
          {ready ? null : appKey ? (
            <button
              type="button"
              onClick={onUseDemo}
              className="cursor-pointer self-start text-white/70 underline decoration-white/40 underline-offset-4 transition-colors hover:text-white"
            >
              Just looking? Explore with sample data
            </button>
          ) : (
            <Button arrow variant="ink" size="sm" className="self-start" onClick={onChangeKey}>
              Add your Client ID
            </Button>
          )}
        </div>
        {ready ? (
          <Button arrow variant="light" size="lg" className="pop px-[30px]" onClick={onContinue}>
            Continue
          </Button>
        ) : (
          <Button
            arrow
            variant="shade"
            size="lg"
            className="px-[30px] text-white/70"
            aria-disabled="true"
          >
            Continue
          </Button>
        )}
      </div>
    </main>
  )
}

function AccountSlot({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-h-[190px] flex-col justify-center gap-[18px]">
      <span className="font-heading text-[15px] tracking-[0.12em] uppercase">{label}</span>
      {children}
    </div>
  )
}

function ConnectedAccount({
  account,
  detail,
  grayscale = false,
  border = 'border-white',
}: {
  account: AccountView
  detail: string
  grayscale?: boolean
  border?: string
}) {
  return (
    <>
      <div className="rise flex items-center gap-[18px]">
        <Avatar
          name={account.displayName}
          imageUrl={account.imageUrl}
          size={96}
          decorative
          className={cn('border-[3px]', border, grayscale && 'grayscale-[0.6]')}
        />
        <div className="min-w-0">
          <div className="truncate font-heading text-[34px] leading-[1.1] font-semibold">
            {account.displayName}
          </div>
          <div className="text-sm">{detail}</div>
        </div>
      </div>
      <span className="inline-flex items-center gap-1.5 self-start rounded-full bg-black/20 px-3 py-1.5 text-[13px] font-semibold">
        <Check aria-hidden="true" className="size-3.5" strokeWidth={3} />
        Connected
      </span>
    </>
  )
}

function EmptyAccount({
  title,
  detail,
  busy,
  disabled = false,
  onConnect,
}: {
  title: string
  detail: string
  busy: boolean
  disabled?: boolean
  onConnect: () => void
}) {
  return (
    <>
      <div className="flex items-center gap-[18px]">
        <span className="inline-flex size-24 flex-none items-center justify-center rounded-full border-2 border-dashed border-white/70">
          <Plus aria-hidden="true" className="size-9" strokeWidth={1.6} />
        </span>
        <div>
          <div className="font-heading text-[34px] leading-[1.1] font-semibold">{title}</div>
          <div className="text-sm">{detail}</div>
        </div>
      </div>
      <Button
        arrow
        variant="light"
        className={cn('self-start', disabled && 'opacity-50')}
        disabled={disabled || busy}
        onClick={onConnect}
      >
        Connect with Spotify
      </Button>
    </>
  )
}

function Waiting() {
  return (
    <div className="rise flex items-center gap-[22px]" role="status">
      <EchoLoader height={72} barWidth={9} gap={7} />
      <div>
        <div className="font-heading text-[30px] leading-[1.1] font-semibold">
          Waiting for Spotify…
        </div>
        <div className="text-sm">Finish signing in on the Spotify page</div>
      </div>
    </div>
  )
}
