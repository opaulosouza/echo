import { describeAccounts } from '@/server/auth/accounts'
import { apiRoute, json, parseBody } from '@/server/http/route-handler'
import { clearAppKey, getSession, storeAppKey } from '@/server/session/session'
import { appKeyRequestSchema } from '@/shared/contracts'

export const PUT = apiRoute(async (request) => {
  const { clientId } = await parseBody(request, appKeyRequestSchema)
  await storeAppKey(clientId)
  return json(describeAccounts(await getSession(), clientId))
})

export const DELETE = apiRoute(async () => {
  await clearAppKey()
  return json(describeAccounts(await getSession(), null))
})
