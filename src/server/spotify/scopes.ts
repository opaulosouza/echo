import 'server-only'
import type { AccountRole } from '@/core/domain/library'

const sourceScopes = [
  'user-read-private',
  'playlist-read-private',
  'playlist-read-collaborative',
  'user-library-read',
  'user-follow-read',
]

const destinationScopes = [
  'user-read-private',
  'playlist-read-private',
  'playlist-read-collaborative',
  'playlist-modify-public',
  'playlist-modify-private',
  'user-library-modify',
  'user-follow-modify',
  'ugc-image-upload',
]

export function scopesFor(role: AccountRole): string[] {
  return role === 'source' ? sourceScopes : destinationScopes
}
