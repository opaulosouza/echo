import type { NextRequest } from 'next/server'
import { getGateway } from '@/server/gateway-factory'
import { apiRoute, json, parseBody, parseInput } from '@/server/http/route-handler'
import { addTracksRequestSchema, resourceIdSchema } from '@/shared/contracts'

export const POST = apiRoute(
  async (request: NextRequest, context: RouteContext<'/api/destination/playlists/[id]/tracks'>) => {
    const id = parseInput(resourceIdSchema, (await context.params).id)
    const { uris } = await parseBody(request, addTracksRequestSchema)
    const gateway = await getGateway('destination')
    return json(await gateway.addTracksToPlaylist(id, uris))
  },
)
