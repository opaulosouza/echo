import { connectDemoAccounts, describeAccounts } from '@/server/auth/accounts'
import { apiRoute, json } from '@/server/http/route-handler'
import { getAppKey, getSession } from '@/server/session/session'

export const POST = apiRoute(async () => {
  const session = await getSession()
  connectDemoAccounts(session)
  await session.save()
  return json(describeAccounts(session, await getAppKey()))
})
