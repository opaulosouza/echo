import { getGateway } from '@/server/gateway-factory'
import { apiRoute, json } from '@/server/http/route-handler'

export const maxDuration = 60

export const GET = apiRoute(async () => {
  const gateway = await getGateway('source')
  return json(await gateway.getLibrary())
})
