import type { Metadata } from 'next'
import { TransferWizard } from '@/features/transfer/transfer-wizard'
import { getEnv } from '@/server/config/env'

export const metadata: Metadata = {
  title: 'Transfer',
  robots: { index: false },
}

export default function TransferPage() {
  return <TransferWizard redirectUri={getEnv().redirectUri} />
}
