import 'server-only'
import { unstable_rethrow } from 'next/navigation'
import type { NextRequest } from 'next/server'
import type { z } from 'zod'
import type { ErrorCode } from '@/core/domain/errors'
import { AppError, isAppError } from '@/core/domain/errors'
import type { ErrorBody } from '@/shared/contracts'
import { getEnv } from '../config/env'

const statusByCode: Record<ErrorCode, number> = {
  NOT_CONFIGURED: 503,
  NOT_CONNECTED: 401,
  SESSION_EXPIRED: 401,
  ACCOUNT_NOT_ALLOWED: 403,
  RATE_LIMITED: 429,
  VALIDATION: 400,
  UPSTREAM: 502,
  ABORTED: 409,
}

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])

type Handler<Context> = (request: NextRequest, context: Context) => Promise<Response>

export function apiRoute<Context>(handler: Handler<Context>): Handler<Context> {
  return async (request, context) => {
    try {
      if (!SAFE_METHODS.has(request.method)) assertSameOrigin(request)
      return await handler(request, context)
    } catch (error) {
      unstable_rethrow(error)
      return errorResponse(error)
    }
  }
}

function originHost(origin: string): string | null {
  try {
    return new URL(origin).host
  } catch {
    return null
  }
}

export function assertSameOrigin(request: NextRequest) {
  const origin = request.headers.get('origin')
  const requestHost =
    request.headers.get('x-forwarded-host')?.split(',')[0]?.trim() ?? request.headers.get('host')
  const sameHost = origin !== null && requestHost !== null && originHost(origin) === requestHost
  if (!origin || (origin !== getEnv().appOrigin && !sameHost)) {
    throw new AppError('VALIDATION', 'Request blocked: it did not come from this site')
  }
}

export function errorResponse(error: unknown): Response {
  const appError = isAppError(error)
    ? error
    : new AppError('UPSTREAM', 'Something went wrong on our side. Please try again.')
  if (!isAppError(error)) console.error(error)
  const body: ErrorBody = {
    error: {
      code: appError.code,
      message: appError.message,
      ...(appError.retryAfterSeconds === undefined
        ? {}
        : { retryAfterSeconds: appError.retryAfterSeconds }),
    },
  }
  const headers = new Headers({ 'Cache-Control': 'no-store' })
  if (appError.retryAfterSeconds !== undefined) {
    headers.set('Retry-After', String(appError.retryAfterSeconds))
  }
  return Response.json(body, { status: statusByCode[appError.code], headers })
}

export function json<T>(data: T, init: ResponseInit = {}): Response {
  const headers = new Headers(init.headers)
  headers.set('Cache-Control', 'no-store')
  return Response.json(data, { ...init, headers })
}

export async function parseBody<Schema extends z.ZodType>(
  request: Request,
  schema: Schema,
): Promise<z.output<Schema>> {
  const raw: unknown = await request.json().catch(() => {
    throw new AppError('VALIDATION', 'Request body must be valid JSON')
  })
  return parseInput(schema, raw)
}

export function parseInput<Schema extends z.ZodType>(
  schema: Schema,
  raw: unknown,
): z.output<Schema> {
  const result = schema.safeParse(raw)
  if (!result.success) {
    const issue = result.error.issues[0]
    const where = issue?.path.length ? `${issue.path.join('.')}: ` : ''
    throw new AppError('VALIDATION', `${where}${issue?.message ?? 'Invalid input'}`)
  }
  return result.data
}
