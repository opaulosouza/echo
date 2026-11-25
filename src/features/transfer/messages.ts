import { isAppError } from '@/core/domain/errors'
import type { AuthErrorCode } from '@/shared/contracts'
import { authErrorCodes } from '@/shared/contracts'

export interface Notice {
  message: string
  action?: { label: string; href: string }
}

const accountNotAllowed =
  'Spotify did not let this account in. Add its name and email in User Management on your Spotify app, then connect again.'

export function authErrorNotice(code: string | null, dashboardUrl: string): Notice | null {
  if (!code || !(authErrorCodes as readonly string[]).includes(code)) return null
  const messages: Record<AuthErrorCode, Notice> = {
    NOT_CONFIGURED: { message: 'Add your Spotify Client ID first, then connect your accounts.' },
    ACCOUNT_NOT_ALLOWED: {
      message: accountNotAllowed,
      action: { label: 'Open Spotify dashboard', href: dashboardUrl },
    },
    ACCESS_DENIED: { message: 'Spotify sign in was cancelled. Try again when you are ready.' },
    INVALID_STATE: {
      message: 'That sign in link expired. Please connect the account again.',
    },
    SAME_ACCOUNT: {
      message:
        'That is the same account you are moving from. On the Spotify page, tap "Not you?" and sign in with the new account.',
    },
    UPSTREAM: { message: 'Spotify did not answer as expected. Please try again in a moment.' },
  }
  return messages[code as AuthErrorCode]
}

export function errorNotice(error: unknown, dashboardUrl: string): Notice {
  if (isAppError(error, 'ACCOUNT_NOT_ALLOWED')) {
    return {
      message: accountNotAllowed,
      action: { label: 'Open Spotify dashboard', href: dashboardUrl },
    }
  }
  if (isAppError(error, 'SESSION_EXPIRED') || isAppError(error, 'NOT_CONNECTED')) {
    return { message: 'Your Spotify session ended. Please connect both accounts again.' }
  }
  if (isAppError(error)) return { message: error.message }
  return { message: 'Something went wrong. Please try again.' }
}
