import type { NextRequest } from 'next/server'
import { completeLogin } from '@/server/auth/oauth-flow'
import { apiRoute } from '@/server/http/route-handler'

export const GET = apiRoute(async (request: NextRequest) => {
  return Response.redirect(await completeLogin(request.nextUrl.searchParams), 303)
})
