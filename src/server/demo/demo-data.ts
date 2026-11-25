import 'server-only'
import type {
  AccountProfile,
  FollowedArtist,
  PlaylistSummary,
  PlaylistTrack,
  SavedItem,
  SourceLibrary,
} from '@/core/domain/library'

export type DemoAccountKind = 'source' | 'destination'

export const DEMO_UNAVAILABLE_MARKER = 'unavailable'

export function createRandom(seed: number) {
  let state = seed >>> 0
  return function next(): number {
    state = (state + 0x6d2b79f5) >>> 0
    let value = state
    value = Math.imul(value ^ (value >>> 15), value | 1)
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61)
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296
  }
}

export function hashString(value: string): number {
  let hash = 2166136261
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

export function demoId(prefix: string, index: number): string {
  return `demo${prefix}${index.toString(36).padStart(4, '0')}`
}

const artistNames = [
  'Neon Harbor',
  'The Paper Lanterns',
  'Velvet Static',
  'Mira Sol',
  'Atlas Fold',
  'Juniper Wolf',
  'Low Tide Club',
  'Orbit Garden',
  'Saint Avenue',
  'Coral Engines',
  'Night Swim',
  'Ivy Static',
  'Glass Parade',
  'Northbound',
  'Honey Arcade',
  'Moth & Lamp',
  'Quiet Reactor',
  'Sunday Satellites',
  'Lia Moreno',
  'Kite Theory',
  'Brass Lungs',
  'Pale Comet',
  'The Long Weekend',
  'Echo Ranch',
  'Copper Fields',
] as const

export const demoProfiles: Record<DemoAccountKind, AccountProfile> = {
  source: {
    id: 'demosource',
    accountId: 'demo-source-account',
    displayName: 'Alex (old account)',
    imageUrl: null,
    provider: 'demo',
  },
  destination: {
    id: 'demodestination',
    accountId: 'demo-destination-account',
    displayName: 'Alex (new account)',
    imageUrl: null,
    provider: 'demo',
  },
}

interface PlaylistSeed {
  name: string
  description: string
  ownership: PlaylistSummary['ownership']
  ownerName: string
  trackCount: number
  isPublic: boolean
  hasCustomCover: boolean
  localFiles: number
  unavailable: number
}

const sourcePlaylistSeeds: PlaylistSeed[] = [
  {
    name: 'Road Trip 2024',
    description: 'Windows down &amp; volume up',
    ownership: 'owned',
    ownerName: 'Alex',
    trackCount: 148,
    isPublic: true,
    hasCustomCover: true,
    localFiles: 2,
    unavailable: 1,
  },
  {
    name: 'Deep Focus',
    description: 'Instrumental tracks to keep you in the zone.',
    ownership: 'owned',
    ownerName: 'Alex',
    trackCount: 86,
    isPublic: false,
    hasCustomCover: false,
    localFiles: 0,
    unavailable: 0,
  },
  {
    name: 'Sunday Morning Coffee',
    description: '',
    ownership: 'owned',
    ownerName: 'Alex',
    trackCount: 42,
    isPublic: true,
    hasCustomCover: true,
    localFiles: 0,
    unavailable: 0,
  },
  {
    name: 'Gym Rotation',
    description: 'No skips. Ever.',
    ownership: 'owned',
    ownerName: 'Alex',
    trackCount: 64,
    isPublic: false,
    hasCustomCover: false,
    localFiles: 1,
    unavailable: 0,
  },
  {
    name: 'Late Night Drive',
    description: 'City lights, slow songs.',
    ownership: 'owned',
    ownerName: 'Alex',
    trackCount: 57,
    isPublic: true,
    hasCustomCover: false,
    localFiles: 0,
    unavailable: 2,
  },
  {
    name: 'Wedding Dance Floor',
    description: 'For Sam &#x26; Jo',
    ownership: 'owned',
    ownerName: 'Alex',
    trackCount: 112,
    isPublic: true,
    hasCustomCover: true,
    localFiles: 0,
    unavailable: 0,
  },
  {
    name: 'Demos & Rough Mixes',
    description: 'Local recordings from the band.',
    ownership: 'owned',
    ownerName: 'Alex',
    trackCount: 9,
    isPublic: false,
    hasCustomCover: false,
    localFiles: 9,
    unavailable: 0,
  },
  {
    name: 'Rainy Day Indie',
    description: '',
    ownership: 'owned',
    ownerName: 'Alex',
    trackCount: 73,
    isPublic: true,
    hasCustomCover: false,
    localFiles: 0,
    unavailable: 0,
  },
  {
    name: 'Flatmates Party Queue',
    description: 'Everyone adds two songs.',
    ownership: 'collaborative',
    ownerName: 'Jordan',
    trackCount: 38,
    isPublic: false,
    hasCustomCover: false,
    localFiles: 0,
    unavailable: 0,
  },
  {
    name: 'Today’s Top Hits',
    description: 'The hottest 50.',
    ownership: 'followed',
    ownerName: 'Spotify',
    trackCount: 50,
    isPublic: true,
    hasCustomCover: true,
    localFiles: 0,
    unavailable: 0,
  },
  {
    name: 'Lo-fi Beats',
    description: 'Beats to relax and study to.',
    ownership: 'followed',
    ownerName: 'Spotify',
    trackCount: 300,
    isPublic: true,
    hasCustomCover: true,
    localFiles: 0,
    unavailable: 0,
  },
  {
    name: 'Indie Workshop',
    description: 'Curated by a friend.',
    ownership: 'followed',
    ownerName: 'Riley',
    trackCount: 61,
    isPublic: true,
    hasCustomCover: false,
    localFiles: 0,
    unavailable: 0,
  },
]

const destinationPlaylistSeeds: PlaylistSeed[] = [
  {
    name: 'Deep Focus',
    description: 'Already moved by hand.',
    ownership: 'owned',
    ownerName: 'Alex',
    trackCount: 20,
    isPublic: false,
    hasCustomCover: false,
    localFiles: 0,
    unavailable: 0,
  },
  {
    name: 'New Discoveries',
    description: '',
    ownership: 'owned',
    ownerName: 'Alex',
    trackCount: 12,
    isPublic: true,
    hasCustomCover: false,
    localFiles: 0,
    unavailable: 0,
  },
]

function toSummary(seed: PlaylistSeed, id: string): PlaylistSummary {
  return {
    id,
    uri: `spotify:playlist:${id}`,
    name: seed.name,
    description: seed.description,
    isPublic: seed.isPublic,
    ownership: seed.ownership,
    ownerName: seed.ownerName,
    trackCount: seed.trackCount,
    imageUrl: null,
    hasCustomCover: seed.hasCustomCover,
  }
}

export function demoPlaylists(kind: DemoAccountKind): PlaylistSummary[] {
  const seeds = kind === 'source' ? sourcePlaylistSeeds : destinationPlaylistSeeds
  return seeds.map((seed, index) => toSummary(seed, demoId(kind === 'source' ? 'pl' : 'dp', index)))
}

export function demoPlaylistTracks(playlistId: string): PlaylistTrack[] {
  const index = demoPlaylists('source').findIndex((playlist) => playlist.id === playlistId)
  const seed = sourcePlaylistSeeds[index]
  if (!seed) return []
  const random = createRandom(hashString(playlistId))
  const tracks: PlaylistTrack[] = Array.from({ length: seed.trackCount }, () => ({
    uri: `spotify:track:${demoId('tr', Math.floor(random() * 5000))}`,
    isLocal: false,
  }))
  for (let local = 0; local < seed.localFiles; local += 1) {
    const position = Math.floor(random() * tracks.length)
    tracks[position] = {
      uri: `spotify:local:Alex:Demos:Rough+mix+${local + 1}:180`,
      isLocal: true,
    }
  }
  for (let missing = 0; missing < seed.unavailable; missing += 1) {
    const position = Math.floor(random() * tracks.length)
    tracks[position] = {
      uri: `spotify:track:${DEMO_UNAVAILABLE_MARKER}${missing}`,
      isLocal: false,
    }
  }
  return tracks
}

function savedItems(type: 'track' | 'album', count: number, seed: number): SavedItem[] {
  const random = createRandom(seed)
  const newest = Date.UTC(2026, 9, 1)
  let addedAt = newest
  return Array.from({ length: count }, (_, index) => {
    addedAt -= Math.floor(random() * 3 * 24 * 60 * 60 * 1000) + 60_000
    return {
      uri: `spotify:${type}:${demoId(type === 'track' ? 'lk' : 'al', index)}`,
      addedAt: new Date(addedAt).toISOString(),
    }
  })
}

function followedArtists(): FollowedArtist[] {
  return artistNames.map((name, index) => ({
    uri: `spotify:artist:${demoId('ar', index)}`,
    name,
  }))
}

export function demoSourceLibrary(): SourceLibrary {
  return {
    playlists: demoPlaylists('source'),
    likedTracks: savedItems('track', 326, 11),
    savedAlbums: savedItems('album', 41, 23),
    followedArtists: followedArtists(),
  }
}
