import type { Metadata } from 'next'
import { TransferWizard } from '@/features/transfer/transfer-wizard'

export const metadata: Metadata = {
  title: 'Transfer',
  robots: { index: false },
}

export default function TransferPage() {
  return <TransferWizard />
}
