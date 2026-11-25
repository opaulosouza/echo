import type { NextRequest } from 'next/server'
import { getGateway } from '@/server/gateway-factory'
import { apiRoute, json, parseInput } from '@/server/http/route-handler'
import {
  PLAYLIST_TRACKS_PAGE_SIZE,
  playlistTracksQuerySchema,
  resourceIdSchema,
} from '@/shared/contracts'

export const GET = apiRoute(
  async (request: NextRequest, context: RouteContext<'/api/source/playlists/[id]/tracks'>) => {
    const id = parseInput(resourceIdSchema, (await context.params).id)
    const { offset } = parseInput(
      playlistTracksQuerySchema,
      Object.fromEntries(request.nextUrl.searchParams),
    )
    const gateway = await getGateway('source')
    return json(await gateway.getPlaylistTracks(id, offset, PLAYLIST_TRACKS_PAGE_SIZE))
  },
)
