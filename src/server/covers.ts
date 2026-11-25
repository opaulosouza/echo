import 'server-only'
import type { CoverCopyResult } from '@/core/domain/library'
import { getGateway } from './gateway-factory'

export async function copyPlaylistCover(
  sourcePlaylistId: string,
  destinationPlaylistId: string,
): Promise<CoverCopyResult> {
  const [source, destination] = await Promise.all([getGateway('source'), getGateway('destination')])
  const jpeg = await source.getPlaylistCoverJpeg(sourcePlaylistId)
  if (!jpeg) return 'skipped'
  await destination.uploadPlaylistCover(destinationPlaylistId, jpeg)
  return 'copied'
}
