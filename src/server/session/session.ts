import 'server-only'
import { cookies } from 'next/headers'
import type { IronSession } from 'iron-session'
import { getIronSession, sealData, unsealData } from 'iron-session'
import type { AccountRole } from '@/core/domain/library'
import { getEnv } from '../config/env'
import type { OAuthState, SessionData, StoredAccount } from './session-data'
import { appKeySchema, oauthStateSchema, storedAccountSchema } from './session-data'

const SESSION_COOKIE = 'echo_session'
const OAUTH_COOKIE = 'echo_oauth'
const APP_KEY_COOKIE = 'echo_app'
const APP_KEY_TTL_SECONDS = 60 * 60 * 24 * 365
const SESSION_TTL_SECONDS = 60 * 60 * 24
const OAUTH_TTL_SECONDS = 60 * 10

function cookieSecurity() {
  const env = getEnv()
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: env.isProduction && env.appOrigin.startsWith('https://'),
    path: '/',
  }
}

export interface AppSession {
  getAccount(role: AccountRole): StoredAccount | null
  setAccount(role: AccountRole, account: StoredAccount): void
  clearAccount(role: AccountRole): void
  clearAll(): void
  save(): Promise<void>
}

export async function getSession(): Promise<AppSession> {
  const cookieStore = await cookies()
  const env = getEnv()
  const session: IronSession<SessionData> = await getIronSession<SessionData>(cookieStore, {
    password: env.sessionSecret,
    cookieName: SESSION_COOKIE,
    ttl: SESSION_TTL_SECONDS,
    cookieOptions: cookieSecurity(),
  })
  return wrapSession(session)
}

function wrapSession(session: IronSession<SessionData>): AppSession {
  return {
    getAccount(role) {
      const parsed = storedAccountSchema.safeParse(session[role])
      return parsed.success ? parsed.data : null
    },
    setAccount(role, account) {
      session[role] = account
    },
    clearAccount(role) {
      delete session[role]
    },
    clearAll() {
      delete session.source
      delete session.destination
    },
    async save() {
      if (session.source === undefined && session.destination === undefined) session.destroy()
      else await session.save()
    },
  }
}

export async function storeOAuthState(value: OAuthState): Promise<void> {
  const cookieStore = await cookies()
  const sealed = await sealData(value, {
    password: getEnv().sessionSecret,
    ttl: OAUTH_TTL_SECONDS,
  })
  cookieStore.set(OAUTH_COOKIE, sealed, {
    ...cookieSecurity(),
    path: '/api/auth',
    maxAge: OAUTH_TTL_SECONDS,
  })
}

export async function consumeOAuthState(): Promise<OAuthState | null> {
  const cookieStore = await cookies()
  const sealed = cookieStore.get(OAUTH_COOKIE)?.value
  cookieStore.set(OAUTH_COOKIE, '', { ...cookieSecurity(), path: '/api/auth', maxAge: 0 })
  if (!sealed) return null
  try {
    const data = await unsealData<unknown>(sealed, {
      password: getEnv().sessionSecret,
      ttl: OAUTH_TTL_SECONDS,
    })
    const parsed = oauthStateSchema.safeParse(data)
    return parsed.success ? parsed.data : null
  } catch {
    return null
  }
}

export async function getAppKey(): Promise<string | null> {
  const cookieStore = await cookies()
  const sealed = cookieStore.get(APP_KEY_COOKIE)?.value
  if (!sealed) return null
  try {
    const data = await unsealData<unknown>(sealed, {
      password: getEnv().sessionSecret,
      ttl: APP_KEY_TTL_SECONDS,
    })
    const parsed = appKeySchema.safeParse(data)
    return parsed.success ? parsed.data.clientId : null
  } catch {
    return null
  }
}

export async function storeAppKey(clientId: string): Promise<void> {
  const cookieStore = await cookies()
  const sealed = await sealData(
    { clientId },
    { password: getEnv().sessionSecret, ttl: APP_KEY_TTL_SECONDS },
  )
  cookieStore.set(APP_KEY_COOKIE, sealed, { ...cookieSecurity(), maxAge: APP_KEY_TTL_SECONDS })
}

export async function clearAppKey(): Promise<void> {
  const cookieStore = await cookies()
  cookieStore.set(APP_KEY_COOKIE, '', { ...cookieSecurity(), maxAge: 0 })
}
