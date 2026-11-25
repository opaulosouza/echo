import { describeAccounts } from '@/server/auth/accounts'
import { apiRoute, json, parseBody } from '@/server/http/route-handler'
import { getAppKey, getSession } from '@/server/session/session'
import { logoutRequestSchema } from '@/shared/contracts'

export const POST = apiRoute(async (request) => {
  const { role } = await parseBody(request, logoutRequestSchema)
  const session = await getSession()
  if (role) session.clearAccount(role)
  else session.clearAll()
  await session.save()
  return json(describeAccounts(session, await getAppKey()))
})
