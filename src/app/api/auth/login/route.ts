import type { NextRequest } from 'next/server'
import { startLogin } from '@/server/auth/oauth-flow'
import { apiRoute, parseInput } from '@/server/http/route-handler'
import { roleSchema } from '@/shared/contracts'

export const GET = apiRoute(async (request: NextRequest) => {
  const role = parseInput(roleSchema, request.nextUrl.searchParams.get('role'))
  return Response.redirect(await startLogin(role), 303)
})
