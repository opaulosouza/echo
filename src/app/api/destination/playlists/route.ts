import { getGateway } from '@/server/gateway-factory'
import { apiRoute, json, parseBody } from '@/server/http/route-handler'
import { createPlaylistRequestSchema } from '@/shared/contracts'

export const GET = apiRoute(async () => {
  const gateway = await getGateway('destination')
  return json({ playlists: await gateway.listPlaylists() })
})

export const POST = apiRoute(async (request) => {
  const draft = await parseBody(request, createPlaylistRequestSchema)
  const gateway = await getGateway('destination')
  return json(await gateway.createPlaylist(draft), { status: 201 })
})
