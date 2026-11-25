import { getGateway } from '@/server/gateway-factory'
import { apiRoute, json, parseBody } from '@/server/http/route-handler'
import { saveLibraryRequestSchema } from '@/shared/contracts'

export const PUT = apiRoute(async (request) => {
  const { uris } = await parseBody(request, saveLibraryRequestSchema)
  const gateway = await getGateway('destination')
  return json(await gateway.saveToLibrary(uris))
})
