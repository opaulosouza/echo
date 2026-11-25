import type { NextRequest } from 'next/server'
import { getGateway } from '@/server/gateway-factory'
import { apiRoute, json, parseInput } from '@/server/http/route-handler'
import { roleSchema } from '@/shared/contracts'

export const GET = apiRoute(async (request: NextRequest) => {
  const role = parseInput(roleSchema, request.nextUrl.searchParams.get('role'))
  const gateway = await getGateway(role)
  return json(await gateway.getLibrarySummary())
})
