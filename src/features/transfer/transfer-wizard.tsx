'use client'

import type { CSSProperties } from 'react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import type { AccountRole, LibrarySummary, SourceLibrary } from '@/core/domain/library'
import type { TransferPlan } from '@/core/transfer/transfer-plan'
import { buildTransferPlan } from '@/core/transfer/transfer-plan'
import type { TransferReport } from '@/core/transfer/transfer-report'
import { cn } from '@/components/ui/cn'
import { scrollToTop } from '@/components/ui/smooth-scroll'
import { siteLinks } from '@/config/site'
import type { AccountsResponse } from '@/shared/contracts'
import { apiClient } from './api-client'
import { AppHeader } from './components/app-header'
import type { Notice } from './messages'
import { authErrorNotice, errorNotice } from './messages'
import { ChooseScreen } from './screens/choose-screen'
import { ConnectScreen } from './screens/connect-screen'
import { DoneScreen } from './screens/done-screen'
import { LoadingScreen } from './screens/loading-screen'
import { SetupScreen } from './screens/setup-screen'
import { TransferScreen } from './screens/transfer-screen'
import type { WizardSelection } from './selection'
import { initialSelection, toTransferSelection } from './selection'
import { useTransfer } from './use-transfer'

type Screen = 'boot' | 'setup' | 'connect' | 'loading' | 'choose' | 'transfer' | 'done'

const LOGIN_REDIRECT_DELAY_MS = 450
const COUNT_UP_SETTLE_MS = 1600
const DONE_PAUSE_MS = 700

const screenTone: Record<Screen, { className: string; rings?: string }> = {
  boot: { className: 'bg-accent', rings: '50% 115%' },
  setup: { className: 'bg-accent', rings: '50% 115%' },
  connect: { className: 'bg-accent', rings: '50% 110%' },
  loading: { className: 'bg-accent' },
  choose: { className: 'bg-canvas' },
  transfer: { className: 'bg-accent', rings: '80% 120%' },
  done: { className: 'bg-accent', rings: '50% 120%' },
}

function wait(milliseconds: number) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds))
}

export function TransferWizard({ redirectUri }: { redirectUri: string }) {
  const router = useRouter()
  const [screen, setScreen] = useState<Screen>('boot')
  const [accounts, setAccounts] = useState<AccountsResponse | null>(null)
  const [summaries, setSummaries] = useState<Partial<Record<AccountRole, LibrarySummary>>>({})
  const [connecting, setConnecting] = useState<AccountRole | null>(null)
  const [notice, setNotice] = useState<Notice | null>(null)
  const [library, setLibrary] = useState<SourceLibrary | null>(null)
  const [songsFound, setSongsFound] = useState<number | null>(null)
  const [selection, setSelection] = useState<WizardSelection>(initialSelection)
  const [plan, setPlan] = useState<TransferPlan | null>(null)
  const [report, setReport] = useState<TransferReport | null>(null)
  const [cancelling, setCancelling] = useState(false)
  const [savingKey, setSavingKey] = useState(false)
  const transfer = useTransfer()
  const [entryScreen, setEntryScreen] = useState<Screen>('boot')
  const previousScreen = useRef<Screen>('boot')

  const loadSummary = useCallback((role: AccountRole) => {
    apiClient
      .getLibrarySummary(role)
      .then((summary) => setSummaries((current) => ({ ...current, [role]: summary })))
      .catch(() => undefined)
  }, [])

  const refreshAccounts = useCallback(async () => {
    const next = await apiClient.getAccounts()
    setAccounts(next)
    setSummaries({})
    if (next.source) loadSummary('source')
    if (next.destination) loadSummary('destination')
    return next
  }, [loadSummary])

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const authNotice = authErrorNotice(params.get('error'), siteLinks.spotifyDashboard)
    if (params.size > 0) window.history.replaceState(null, '', window.location.pathname)
    let active = true
    apiClient
      .getAccounts()
      .then((next) => {
        if (!active) return
        setAccounts(next)
        if (next.source) loadSummary('source')
        if (next.destination) loadSummary('destination')
        const entry = !next.appKey && !next.source && !next.destination ? 'setup' : 'connect'
        setEntryScreen(entry)
        setScreen(entry)
        if (authNotice) setNotice(authNotice)
      })
      .catch((error: unknown) => {
        if (!active) return
        setNotice(authNotice ?? errorNotice(error, siteLinks.spotifyDashboard))
        setEntryScreen('connect')
        setScreen('connect')
      })
    return () => {
      active = false
    }
  }, [loadSummary])

  useEffect(() => {
    const previous = previousScreen.current
    previousScreen.current = screen
    if (previous === 'boot' || screen === 'boot') return
    scrollToTop({ immediate: true })
    document.querySelector<HTMLElement>('[data-screen-title]')?.focus({ preventScroll: true })
  }, [screen])

  const go = useCallback((next: Screen, nextNotice: Notice | null = null) => {
    setNotice(nextNotice)
    setScreen(next)
  }, [])

  const connect = useCallback((role: AccountRole) => {
    setNotice(null)
    setConnecting(role)
    window.setTimeout(() => {
      window.location.assign(apiClient.loginUrl(role))
    }, LOGIN_REDIRECT_DELAY_MS)
  }, [])

  const startDemo = useCallback(async () => {
    try {
      setNotice(null)
      const next = await apiClient.connectDemo()
      setAccounts(next)
      setSummaries({})
      loadSummary('source')
      loadSummary('destination')
      go('connect')
    } catch (error) {
      setNotice(errorNotice(error, siteLinks.spotifyDashboard))
    }
  }, [loadSummary, go])

  const saveKey = useCallback(
    async (clientId: string) => {
      setSavingKey(true)
      try {
        setAccounts(await apiClient.saveAppKey(clientId))
        go('connect')
      } catch (error) {
        setNotice(errorNotice(error, siteLinks.spotifyDashboard))
      } finally {
        setSavingKey(false)
      }
    },
    [go],
  )

  const forgetKey = useCallback(async () => {
    try {
      setAccounts(await apiClient.forgetAppKey())
      setNotice(null)
    } catch (error) {
      setNotice(errorNotice(error, siteLinks.spotifyDashboard))
    }
  }, [])

  const signOut = useCallback(async () => {
    transfer.cancel()
    await apiClient.logout().catch(() => undefined)
    router.push('/')
  }, [router, transfer])

  const readLibrary = useCallback(async () => {
    go('loading')
    setSongsFound(null)
    try {
      const loaded = await apiClient.getSourceLibrary()
      const playlistSongs = loaded.playlists.reduce((sum, playlist) => sum + playlist.trackCount, 0)
      setSongsFound(loaded.likedTracks.length + playlistSongs)
      setLibrary(loaded)
      setSelection(initialSelection)
      await wait(COUNT_UP_SETTLE_MS)
      go('choose')
    } catch (error) {
      go('connect', errorNotice(error, siteLinks.spotifyDashboard))
    }
  }, [go])

  const startTransfer = useCallback(async () => {
    if (!library) return
    const nextPlan = buildTransferPlan(library, toTransferSelection(library, selection))
    setPlan(nextPlan)
    setCancelling(false)
    go('transfer')
    const result = await transfer.start(nextPlan)
    if (result.status === 'cancelled') {
      const destination = accounts?.destination?.displayName ?? 'the new account'
      go('choose', {
        message: `Transfer cancelled. Everything copied so far stays on ${destination}.`,
      })
      return
    }
    await wait(DONE_PAUSE_MS)
    setReport(result)
    go('done')
  }, [library, selection, transfer, accounts, go])

  const cancelTransfer = useCallback(() => {
    setCancelling(true)
    transfer.cancel()
  }, [transfer])

  const retry = useCallback(() => {
    const code = report?.error?.code
    if (code === 'SESSION_EXPIRED' || code === 'NOT_CONNECTED' || code === 'ACCOUNT_NOT_ALLOWED') {
      refreshAccounts().catch(() => undefined)
      go('connect')
    } else {
      go('choose')
    }
  }, [report, refreshAccounts, go])

  const tone = screenTone[screen]
  const source = accounts?.source ?? null
  const destination = accounts?.destination ?? null
  const header = useMemo(() => {
    if (screen === 'setup') {
      return { step: '00 / 03 · Set up', tone: 'red' as const, action: null }
    }
    if (screen === 'connect') {
      return {
        step: '01 / 03 · Connect',
        tone: 'red' as const,
        action: source || destination ? { label: 'Sign out', onClick: signOut } : null,
      }
    }
    if (screen === 'choose') {
      return {
        step: '02 / 03 · Choose',
        tone: 'dark' as const,
        action: { label: 'Sign out', onClick: signOut },
      }
    }
    if (screen === 'transfer') {
      return {
        step: '03 / 03 · Transfer',
        tone: 'red' as const,
        action: {
          label: cancelling ? 'Cancelling…' : 'Cancel',
          onClick: cancelTransfer,
          disabled: cancelling,
        },
      }
    }
    return null
  }, [screen, source, destination, signOut, cancelling, cancelTransfer])

  return (
    <div
      key={screen === 'boot' || screen === entryScreen ? 'entry' : screen}
      className={cn(
        'screen flex min-h-dvh flex-col text-white',
        tone.className,
        tone.rings && 'rings',
        screen === 'transfer' && 'overflow-hidden',
      )}
      style={tone.rings ? ({ '--rings-at': tone.rings } as CSSProperties) : undefined}
    >
      {header && (
        <AppHeader
          step={header.step}
          tone={header.tone}
          source={source}
          destination={destination}
          action={header.action}
          linkHome={screen !== 'transfer'}
        />
      )}

      {screen === 'setup' && (
        <SetupScreen
          redirectUri={redirectUri}
          currentKey={accounts?.appKey ?? null}
          saving={savingKey}
          notice={notice}
          onSave={saveKey}
          onKeep={() => go('connect')}
          onForget={forgetKey}
          onUseDemo={startDemo}
        />
      )}
      {screen === 'connect' && (
        <ConnectScreen
          source={source}
          destination={destination}
          summaries={summaries}
          connecting={connecting}
          loadingAccounts={accounts === null}
          appKey={accounts?.appKey ?? null}
          onChangeKey={() => go('setup')}
          notice={notice}
          onConnect={connect}
          onUseDemo={startDemo}
          onContinue={readLibrary}
        />
      )}
      {screen === 'loading' && <LoadingScreen songsFound={songsFound} />}
      {screen === 'choose' && library && (
        <ChooseScreen
          library={library}
          selection={selection}
          notice={notice}
          onChange={setSelection}
          onBack={() => go('connect')}
          onStart={startTransfer}
        />
      )}
      {screen === 'transfer' && plan && <TransferScreen plan={plan} progress={transfer.progress} />}
      {screen === 'done' && report && (
        <DoneScreen
          report={report}
          destinationName={destination?.displayName ?? 'your new account'}
          onRetry={retry}
          onHome={() => router.push('/')}
        />
      )}
    </div>
  )
}
