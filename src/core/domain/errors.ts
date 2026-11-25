export const errorCodes = [
  'NOT_CONFIGURED',
  'NOT_CONNECTED',
  'SESSION_EXPIRED',
  'ACCOUNT_NOT_ALLOWED',
  'RATE_LIMITED',
  'VALIDATION',
  'UPSTREAM',
  'ABORTED',
] as const

export type ErrorCode = (typeof errorCodes)[number]

export interface AppErrorOptions {
  retryAfterSeconds?: number
  cause?: unknown
}

export class AppError extends Error {
  override readonly name = 'AppError'
  readonly code: ErrorCode
  readonly retryAfterSeconds: number | undefined

  constructor(code: ErrorCode, message: string, options: AppErrorOptions = {}) {
    super(message, { cause: options.cause })
    this.code = code
    this.retryAfterSeconds = options.retryAfterSeconds
  }
}

export function isAppError(error: unknown, code?: ErrorCode): error is AppError {
  return error instanceof AppError && (code === undefined || error.code === code)
}

export function isErrorCode(value: unknown): value is ErrorCode {
  return typeof value === 'string' && (errorCodes as readonly string[]).includes(value)
}

const fatalCodes: readonly ErrorCode[] = [
  'NOT_CONFIGURED',
  'NOT_CONNECTED',
  'SESSION_EXPIRED',
  'ACCOUNT_NOT_ALLOWED',
  'ABORTED',
]

export function isFatalError(error: unknown): boolean {
  return isAppError(error) && fatalCodes.includes(error.code)
}

export function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message
  return 'Unexpected error'
}
