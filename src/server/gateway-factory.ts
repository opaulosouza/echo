import 'server-only'
import { AppError } from '@/core/domain/errors'
import type { AccountRole } from '@/core/domain/library'
import type { MusicGateway } from '@/core/ports/music-gateway'
import { requireSpotifyConfig } from './config/env'
import { DemoMusicGateway } from './demo/demo-gateway'
import type { AppSession } from './session/session'
import { getSession } from './session/session'
import type { StoredAccount } from './session/session-data'
import { isExpiringSoon, refreshTokens } from './spotify/auth'
import type { TokenProvider } from './spotify/http-client'
import { SpotifyHttpClient } from './spotify/http-client'
import { SpotifyMusicGateway } from './spotify/spotify-gateway'

export async function getGateway(role: AccountRole): Promise<MusicGateway> {
  const session = await getSession()
  const account = session.getAccount(role)
  if (!account) {
    throw new AppError('NOT_CONNECTED', `Connect the ${role} account first.`)
  }
  return createGateway(role, account, session)
}

export function createGateway(
  role: AccountRole,
  account: StoredAccount,
  session: AppSession,
): MusicGateway {
  if (account.provider === 'demo') return new DemoMusicGateway(role)
  const client = new SpotifyHttpClient({ tokens: sessionTokenProvider(role, account, session) })
  return new SpotifyMusicGateway({ client, currentUserId: account.profile.id })
}

function sessionTokenProvider(
  role: AccountRole,
  account: Extract<StoredAccount, { provider: 'spotify' }>,
  session: AppSession,
): TokenProvider {
  const config = requireSpotifyConfig()
  let tokens = account.tokens

  async function refresh(): Promise<string> {
    tokens = await refreshTokens(config, tokens)
    session.setAccount(role, { ...account, tokens })
    await session.save()
    return tokens.accessToken
  }

  return {
    async getAccessToken() {
      return isExpiringSoon(tokens) ? refresh() : tokens.accessToken
    },
    refreshAccessToken: refresh,
  }
}
