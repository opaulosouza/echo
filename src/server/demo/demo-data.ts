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

export const demoProfiles: Record<DemoAccountKind, AccountProfile> = {
  source: {
    id: 'demosource',
    accountId: 'demo-source-account',
    displayName: 'alex.old',
    imageUrl: '/avatar-example.webp',
    provider: 'demo',
  },
  destination: {
    id: 'demodestination',
    accountId: 'demo-destination-account',
    displayName: 'alex.new',
    imageUrl: '/avatar-example.webp',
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

function own(name: string, trackCount: number, extra: Partial<PlaylistSeed> = {}): PlaylistSeed {
  return {
    name,
    description: '',
    ownership: 'owned',
    ownerName: 'alex.old',
    trackCount,
    isPublic: true,
    hasCustomCover: false,
    localFiles: 0,
    unavailable: 0,
    ...extra,
  }
}

function followed(name: string, ownerName: string, trackCount: number): PlaylistSeed {
  return own(name, trackCount, { ownership: 'followed', ownerName, hasCustomCover: true })
}

const sourcePlaylistSeeds: PlaylistSeed[] = [
  own('Late night drives', 86, {
    description: 'City lights &amp; slow songs.',
    hasCustomCover: true,
    unavailable: 1,
  }),
  own('Gym rotation', 52, { isPublic: false }),
  followed('Focus flow', 'Lena M.', 60),
  own('Sunday coffee', 41, { description: 'Slow mornings.' }),
  own('Road trip 2025', 133, { hasCustomCover: true, localFiles: 2 }),
  followed('Indie discoveries', 'Marco R.', 75),
  own('Old school hip hop', 210, { unavailable: 2 }),
  own('Wedding playlist', 64, { description: 'For Sam &#x26; Jo.', hasCustomCover: true }),
  followed('Lofi study', 'Spotify fan', 120),
  own('Summer 2024', 98),
  own('Rainy day', 37, { isPublic: false }),
  followed('Jazz evenings', 'Ana P.', 48),
  own('Throwback Thursdays', 77),
  own('Band demos', 9, { isPublic: false, localFiles: 9 }),
  own('Flatmates party queue', 58, { ownership: 'collaborative', ownerName: 'Jordan' }),
  own('Morning run', 45),
  followed('Fresh finds weekly', 'Spotify fan', 30),
  own('Cooking at home', 39),
  own('Deep work', 112, { isPublic: false, hasCustomCover: true }),
  own('Acoustic covers', 54),
  followed('Brazilian classics', 'Rafa S.', 92),
  own('Dinner party', 46),
  own('Songs of the year', 100, { hasCustomCover: true }),
  own('Sleep sounds', 28, { isPublic: false }),
]

const destinationPlaylistSeeds: PlaylistSeed[] = [
  own('Gym rotation', 20, { ownerName: 'alex.new' }),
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
    tracks[Math.floor(random() * tracks.length)] = {
      uri: `spotify:local:alex:demos:take+${local + 1}:180`,
      isLocal: true,
    }
  }
  for (let missing = 0; missing < seed.unavailable; missing += 1) {
    tracks[Math.floor(random() * tracks.length)] = {
      uri: `spotify:track:${DEMO_UNAVAILABLE_MARKER}${index}x${missing}`,
      isLocal: false,
    }
  }
  return tracks
}

function savedItems(type: 'track' | 'album', count: number, seed: number): SavedItem[] {
  const random = createRandom(seed)
  let addedAt = Date.UTC(2026, 9, 1)
  return Array.from({ length: count }, (_, index) => {
    addedAt -= Math.floor(random() * 2 * 24 * 60 * 60 * 1000) + 60_000
    return {
      uri: `spotify:${type}:${demoId(type === 'track' ? 'lk' : 'al', index)}`,
      addedAt: new Date(addedAt).toISOString(),
    }
  })
}

const artistFirstWords = [
  'Neon',
  'Velvet',
  'Paper',
  'Golden',
  'Quiet',
  'Copper',
  'Silver',
  'Lunar',
  'Coral',
  'Honey',
  'Glass',
  'Static',
  'Northern',
  'Midnight',
  'Wild',
] as const
const artistSecondWords = [
  'Harbor',
  'Lanterns',
  'Engines',
  'Parade',
  'Satellites',
  'Reactor',
  'Fields',
  'Theory',
  'Arcade',
  'Wolves',
  'Rivers',
  'Comets',
  'Gardens',
  'Echoes',
] as const

function followedArtists(): FollowedArtist[] {
  return Array.from({ length: 210 }, (_, index) => {
    const first = artistFirstWords[index % artistFirstWords.length]
    const second =
      artistSecondWords[Math.floor(index / artistFirstWords.length) % artistSecondWords.length]
    return { uri: `spotify:artist:${demoId('ar', index)}`, name: `${first} ${second}` }
  })
}

export function demoSourceLibrary(): SourceLibrary {
  return {
    playlists: demoPlaylists('source'),
    likedTracks: savedItems('track', 1812, 11),
    savedAlbums: savedItems('album', 94, 23),
    followedArtists: followedArtists(),
  }
}
