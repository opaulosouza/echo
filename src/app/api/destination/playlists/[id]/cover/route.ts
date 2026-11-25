import type { NextRequest } from 'next/server'
import { copyPlaylistCover } from '@/server/covers'
import { apiRoute, json, parseBody, parseInput } from '@/server/http/route-handler'
import { copyCoverRequestSchema, resourceIdSchema } from '@/shared/contracts'

export const PUT = apiRoute(
  async (request: NextRequest, context: RouteContext<'/api/destination/playlists/[id]/cover'>) => {
    const destinationPlaylistId = parseInput(resourceIdSchema, (await context.params).id)
    const { sourcePlaylistId } = await parseBody(request, copyCoverRequestSchema)
    return json({ result: await copyPlaylistCover(sourcePlaylistId, destinationPlaylistId) })
  },
)
