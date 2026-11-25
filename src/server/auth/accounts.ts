import 'server-only'
import type { AccountRole } from '@/core/domain/library'
import type { AccountView, AccountsResponse } from '@/shared/contracts'
import { demoProfiles } from '../demo/demo-data'
import type { AppSession } from '../session/session'
import type { StoredAccount } from '../session/session-data'

export function otherRole(role: AccountRole): AccountRole {
  return role === 'source' ? 'destination' : 'source'
}

export function toAccountView(account: StoredAccount | null): AccountView | null {
  if (!account) return null
  return {
    id: account.profile.id,
    displayName: account.profile.displayName,
    imageUrl: account.profile.imageUrl,
    provider: account.provider,
  }
}

export function maskClientId(clientId: string): string {
  return `${clientId.slice(0, 4)}…${clientId.slice(-4)}`
}

export function describeAccounts(session: AppSession, appKey: string | null): AccountsResponse {
  return {
    appKey: appKey ? maskClientId(appKey) : null,
    source: toAccountView(session.getAccount('source')),
    destination: toAccountView(session.getAccount('destination')),
  }
}

export function connectDemoAccounts(session: AppSession) {
  session.setAccount('source', { provider: 'demo', profile: demoProfiles.source })
  session.setAccount('destination', { provider: 'demo', profile: demoProfiles.destination })
}

export type ConnectResult = 'connected' | 'same_account'

export function connectAccount(
  session: AppSession,
  role: AccountRole,
  account: StoredAccount,
): ConnectResult {
  const other = session.getAccount(otherRole(role))
  if (other?.provider === 'demo') session.clearAccount(otherRole(role))
  else if (other && other.profile.accountId === account.profile.accountId) return 'same_account'
  session.setAccount(role, account)
  return 'connected'
}
