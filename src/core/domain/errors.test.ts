import { describe, expect, it } from 'vitest'
import { AppError, errorMessage, isAppError, isErrorCode, isFatalError } from './errors'

describe('AppError', () => {
  it('carries a code and an optional retry delay', () => {
    const error = new AppError('RATE_LIMITED', 'Slow down', { retryAfterSeconds: 30 })
    expect(error).toBeInstanceOf(Error)
    expect(error.code).toBe('RATE_LIMITED')
    expect(error.retryAfterSeconds).toBe(30)
    expect(isAppError(error, 'RATE_LIMITED')).toBe(true)
    expect(isAppError(error, 'UPSTREAM')).toBe(false)
  })

  it('classifies fatal errors', () => {
    expect(isFatalError(new AppError('SESSION_EXPIRED', 'x'))).toBe(true)
    expect(isFatalError(new AppError('UPSTREAM', 'x'))).toBe(false)
    expect(isFatalError(new Error('x'))).toBe(false)
  })

  it('recognises valid codes', () => {
    expect(isErrorCode('VALIDATION')).toBe(true)
    expect(isErrorCode('NOPE')).toBe(false)
  })

  it('extracts a message from anything thrown', () => {
    expect(errorMessage(new Error('boom'))).toBe('boom')
    expect(errorMessage('boom')).toBe('Unexpected error')
  })
})
