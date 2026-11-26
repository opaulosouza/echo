'use client'

import type { FormEvent, ReactNode } from 'react'
import { useId, useState } from 'react'
import { ArrowUpRight, Check, Copy, LockKeyhole, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/components/ui/cn'
import { siteLinks } from '@/config/site'
import { clientIdSchema } from '@/shared/contracts'
import { NoticeBanner } from '../components/notice-banner'
import type { Notice } from '../messages'

interface SetupScreenProps {
  redirectUri: string
  currentKey: string | null
  saving: boolean
  notice: Notice | null
  onSave: (clientId: string) => void
  onKeep: () => void
  onForget: () => void
  onUseDemo: () => void
}

const COPIED_MS = 1600

export function SetupScreen({
  redirectUri,
  currentKey,
  saving,
  notice,
  onSave,
  onKeep,
  onForget,
  onUseDemo,
}: SetupScreenProps) {
  const inputId = useId()
  const hintId = useId()
  const [value, setValue] = useState('')
  const [copied, setCopied] = useState(false)
  const trimmed = value.trim()
  const valid = clientIdSchema.safeParse(trimmed).success
  const invalid = trimmed.length > 0 && !valid

  function copyRedirect() {
    navigator.clipboard
      .writeText(redirectUri)
      .then(() => {
        setCopied(true)
        window.setTimeout(() => setCopied(false), COPIED_MS)
      })
      .catch(() => undefined)
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (valid && !saving) onSave(trimmed)
  }

  return (
    <main className="mx-auto flex w-full max-w-[1320px] flex-col gap-10 px-5 pt-6 pb-16 sm:px-8">
      <div className="flex flex-col gap-5">
        <h1
          data-screen-title
          tabIndex={-1}
          className="rise m-0 font-display text-[clamp(56px,9vw,140px)] leading-[0.88] font-normal uppercase outline-none"
        >
          First, your
          <br />
          own key.
        </h1>
        <p className="rise m-0 max-w-[56ch] text-base leading-[1.6] text-white/90 [--i:1]">
          Spotify lets each app serve only five people, so Echo runs on a free app that you create.
          It takes about three minutes and you only do it once.
        </p>
      </div>

      {notice && <NoticeBanner notice={notice} />}

      <div className="rise grid grid-cols-1 items-start gap-8 [--i:2] md:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] md:gap-14">
        <ol className="m-0 flex list-none flex-col p-0">
          <Step number={1} title="Open the Spotify dashboard">
            Log in with your <b className="font-semibold text-white">old account</b>. It becomes the
            owner of the app and needs Spotify Premium.
            <a
              href={siteLinks.spotifyDashboard}
              target="_blank"
              rel="noreferrer"
              className="mt-3 flex w-fit items-center gap-1.5 font-semibold text-white underline decoration-white/50 underline-offset-4 transition-colors hover:decoration-white"
            >
              developer.spotify.com/dashboard
              <ArrowUpRight aria-hidden="true" className="size-4" strokeWidth={2.4} />
            </a>
          </Step>
          <Step number={2} title="Create an app">
            Any name and description. Under APIs, tick{' '}
            <b className="font-semibold text-white">Web API</b>. Paste this as the{' '}
            <b className="font-semibold text-white">Redirect URI</b>, then save.
            <span className="mt-3 flex max-w-[460px] items-center gap-2 rounded-xl bg-black/20 py-1.5 pr-1.5 pl-3.5">
              <code className="min-w-0 flex-1 truncate text-[13px]">{redirectUri}</code>
              <button
                type="button"
                onClick={copyRedirect}
                className="press inline-flex flex-none cursor-pointer items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-[13px] font-semibold text-ink"
              >
                {copied ? (
                  <Check aria-hidden="true" className="size-3.5" strokeWidth={3} />
                ) : (
                  <Copy aria-hidden="true" className="size-3.5" strokeWidth={2.2} />
                )}
                <span aria-live="polite">{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </span>
          </Step>
          <Step number={3} title="Add your new account">
            In the app, open <b className="font-semibold text-white">User Management</b> and add the
            name and email of the account you are moving to.
          </Step>
          <Step number={4} title="Copy the Client ID">
            It is on the app&apos;s <b className="font-semibold text-white">Settings</b> page, under
            Basic Information. Paste it here.
          </Step>
        </ol>

        <form
          onSubmit={submit}
          className="flex flex-col rounded-[22px] bg-ink p-6 md:sticky md:top-24 md:rounded-[28px] md:p-8"
        >
          <h2 className="m-0 font-heading text-[28px] font-semibold">Paste your Client ID</h2>
          <p className="mt-1.5 mb-6 text-sm leading-[1.6] text-soft">
            Only the Client ID. Echo never asks for your Client Secret.
          </p>
          <label
            htmlFor={inputId}
            className="mb-2.5 font-heading text-[13px] font-medium tracking-[0.12em] uppercase"
          >
            Client ID
          </label>
          <input
            id={inputId}
            value={value}
            onChange={(event) => setValue(event.target.value)}
            autoComplete="off"
            spellCheck={false}
            inputMode="text"
            placeholder="32 letters and numbers"
            aria-invalid={invalid}
            aria-describedby={hintId}
            className={cn(
              'w-full rounded-[14px] border bg-surface p-4 font-mono text-base text-white transition-colors outline-none placeholder:text-faint focus:border-white',
              invalid ? 'border-[#ff6b6b]' : 'border-line-strong',
            )}
          />
          <p
            id={hintId}
            className={cn(
              'mt-2 mb-0 min-h-5 text-[13px]',
              invalid ? 'text-[#ff8a8a]' : valid ? 'text-quiet' : 'text-faint',
            )}
          >
            {invalid
              ? 'A Client ID has 32 letters and numbers'
              : valid
                ? 'Looks right'
                : 'Looks like 3f9a1c0be47d4a2c9e8f6b5a1d2c3e4f'}
          </p>
          <Button
            arrow
            type="submit"
            variant={valid ? 'light' : 'shade'}
            size="lg"
            className={cn('mt-4 w-full', !valid && 'text-white/60')}
            disabled={!valid || saving}
          >
            {saving ? 'Saving…' : 'Save and continue'}
          </Button>
          {currentKey && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-sm text-soft">
              <button
                type="button"
                onClick={onKeep}
                className="cursor-pointer underline decoration-white/30 underline-offset-4 transition-colors hover:text-white"
              >
                Keep current key ({currentKey})
              </button>
              <button
                type="button"
                onClick={onForget}
                className="cursor-pointer underline decoration-white/30 underline-offset-4 transition-colors hover:text-white"
              >
                Forget it
              </button>
            </div>
          )}
          <ul className="mt-6 mb-0 flex list-none flex-col gap-3 border-t border-line p-0 pt-5 text-[13px] leading-[1.5] text-soft">
            <Fact icon={<LockKeyhole aria-hidden="true" className="mt-0.5 size-4 flex-none" />}>
              Kept in an encrypted cookie on this device. No database, no account on Echo.
            </Fact>
            <Fact icon={<RotateCcw aria-hidden="true" className="mt-0.5 size-4 flex-none" />}>
              Replace or forget it any time with Change key.
            </Fact>
          </ul>
          <button
            type="button"
            onClick={onUseDemo}
            className="mt-5 cursor-pointer self-start text-sm text-white/75 underline decoration-white/40 underline-offset-4 transition-colors hover:text-white"
          >
            Just looking? Explore with sample data
          </button>
        </form>
      </div>
    </main>
  )
}

function Step({ number, title, children }: { number: number; title: string; children: ReactNode }) {
  return (
    <li className="grid grid-cols-[40px_minmax(0,1fr)] gap-3 border-t border-white/30 py-[22px] last:border-b md:grid-cols-[56px_minmax(0,1fr)] md:gap-4">
      <span aria-hidden="true" className="font-display text-[30px] leading-none md:text-[40px]">
        {number}
      </span>
      <div className="flex flex-col">
        <span className="mt-0.5 mb-1.5 font-heading text-[22px] leading-[1.2] font-semibold">
          <span className="sr-only">Step {number}: </span>
          {title}
        </span>
        <div className="text-sm leading-[1.6] text-white/85">{children}</div>
      </div>
    </li>
  )
}

function Fact({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <li className="flex gap-2.5">
      {icon}
      <span>{children}</span>
    </li>
  )
}
