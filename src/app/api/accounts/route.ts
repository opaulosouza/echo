import { describeAccounts } from '@/server/auth/accounts'
import { apiRoute, json } from '@/server/http/route-handler'
import { getAppKey, getSession } from '@/server/session/session'

export const GET = apiRoute(async () =>
  json(describeAccounts(await getSession(), await getAppKey())),
)
