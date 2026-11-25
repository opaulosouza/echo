import { isAppError } from '@/core/domain/errors'
import type { AuthErrorCode } from '@/shared/contracts'
import { authErrorCodes } from '@/shared/contracts'

export interface Notice {
  message: string
  action?: { label: string; href: string }
}

const accountNotAllowed =
  'Spotify limits each developer app to 5 authorised accounts, so this public version only works for invited users. You can run your own copy from GitHub.'

export function authErrorNotice(code: string | null, repositoryUrl: string): Notice | null {
  if (!code || !(authErrorCodes as readonly string[]).includes(code)) return null
  const messages: Record<AuthErrorCode, Notice> = {
    NOT_CONFIGURED: {
      message:
        'This copy of Echo has no Spotify app configured yet, so it can only run with sample data.',
    },
    ACCOUNT_NOT_ALLOWED: {
      message: accountNotAllowed,
      action: { label: 'Run your own copy', href: repositoryUrl },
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

export function errorNotice(error: unknown, repositoryUrl: string): Notice {
  if (isAppError(error, 'ACCOUNT_NOT_ALLOWED')) {
    return {
      message: accountNotAllowed,
      action: { label: 'Run your own copy', href: repositoryUrl },
    }
  }
  if (isAppError(error, 'SESSION_EXPIRED') || isAppError(error, 'NOT_CONNECTED')) {
    return { message: 'Your Spotify session ended. Please connect both accounts again.' }
  }
  if (isAppError(error)) return { message: error.message }
  return { message: 'Something went wrong. Please try again.' }
}
