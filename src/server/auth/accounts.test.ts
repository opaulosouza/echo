import { describe, expect, it, vi } from 'vitest'
import type { AccountRole } from '@/core/domain/library'
import type { AppSession } from '../session/session'
import type { StoredAccount } from '../session/session-data'
import {
  connectAccount,
  connectDemoAccounts,
  describeAccounts,
  maskClientId,
  otherRole,
} from './accounts'

vi.mock('../config/env', () => ({ getEnv: () => ({ spotify: null }) }))

function memorySession(): AppSession {
  const accounts: Partial<Record<AccountRole, StoredAccount>> = {}
  return {
    getAccount: (role) => accounts[role] ?? null,
    setAccount: (role, account) => {
      accounts[role] = account
    },
    clearAccount: (role) => {
      delete accounts[role]
    },
    clearAll: () => {
      delete accounts.source
      delete accounts.destination
    },
    save: async () => undefined,
  }
}

function spotifyAccount(accountId: string): StoredAccount {
  return {
    provider: 'spotify',
    clientId: 'c'.repeat(32),
    profile: {
      id: accountId,
      accountId,
      displayName: accountId,
      imageUrl: null,
      provider: 'spotify',
    },
    tokens: { accessToken: 'a', refreshToken: 'r', expiresAt: 0 },
  }
}

describe('accounts', () => {
  it('connects both demo accounts', () => {
    const session = memorySession()
    connectDemoAccounts(session)
    expect(describeAccounts(session, null)).toMatchObject({
      appKey: null,
      source: { provider: 'demo' },
      destination: { provider: 'demo' },
    })
  })

  it('blocks the same Spotify account on both sides', () => {
    const session = memorySession()
    expect(connectAccount(session, 'source', spotifyAccount('acc1'))).toBe('connected')
    expect(connectAccount(session, 'destination', spotifyAccount('acc1'))).toBe('same_account')
    expect(session.getAccount('destination')).toBeNull()
    expect(connectAccount(session, 'destination', spotifyAccount('acc2'))).toBe('connected')
  })

  it('replaces the demo account on the other side when a real one connects', () => {
    const session = memorySession()
    connectDemoAccounts(session)
    connectAccount(session, 'source', spotifyAccount('acc1'))
    expect(session.getAccount('destination')).toBeNull()
    expect(session.getAccount('source')?.provider).toBe('spotify')
  })

  it('never exposes tokens in the account view', () => {
    const session = memorySession()
    connectAccount(session, 'source', spotifyAccount('acc1'))
    expect(JSON.stringify(describeAccounts(session, null))).not.toContain('refreshToken')
    expect(otherRole('source')).toBe('destination')
    expect(otherRole('destination')).toBe('source')
  })

  it('shows only the ends of the client id', () => {
    expect(maskClientId('3f9a1c0be47d4a2c9e8f6b5a1d2c3e4f')).toBe('3f9a…3e4f')
    expect(describeAccounts(memorySession(), '3f9a1c0be47d4a2c9e8f6b5a1d2c3e4f').appKey).toBe(
      '3f9a…3e4f',
    )
  })
})
