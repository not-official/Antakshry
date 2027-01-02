export type Provider = 'demo' | 'musicbrainz' | 'commons' | 'wikidata'
export interface MusicArtist {
  name: string
  providerId?: string
}
export interface MusicAlbum {
  name: string
  providerId?: string
  releaseDate?: string
}
export interface MusicLicenseInformation {
  name: string
  url?: string
  attribution: string
  audioAllowed: boolean
}
export interface MusicPlaybackSource {
  kind: 'synth' | 'media'
  url?: string
  expiresAt?: number
}
export interface MusicTrack {
  id: number
  provider: Provider
  providerId: string
  title: string
  artist: string
  album: string
  genre: string
  year: number
  artworkUrl?: string
  durationMs?: number
  releaseDate?: string
  explicit?: boolean
  isrc?: string
  playback: 'synth' | 'media' | 'external'
  license: MusicLicenseInformation
  externalLinks: string[]
}
export interface MusicSearchOptions {
  query: string
  by?: 'track' | 'artist' | 'album'
  offset?: number
  genre?: string
  signal?: AbortSignal
}
export interface MusicSearchResult {
  tracks: MusicTrack[]
  next?: number
}
export interface MusicProviderCapabilities {
  searchBy: ('track' | 'artist' | 'album')[]
  audio: boolean
  artwork: boolean
}
export class MusicProviderError extends Error {
  status: number
  constructor(message: string, status = 503) {
    super(message)
    this.status = status
  }
}
export interface MusicProvider {
  getCapabilities(): MusicProviderCapabilities
  searchTracks(options: MusicSearchOptions): Promise<MusicSearchResult>
  searchArtists?(options: MusicSearchOptions): Promise<MusicArtist[]>
  searchAlbums?(options: MusicSearchOptions): Promise<MusicAlbum[]>
  getArtist?(id: string): Promise<MusicArtist | undefined>
  getTrack?(id: string): Promise<MusicTrack | undefined>
  getPlaybackSource?(track: MusicTrack): Promise<MusicPlaybackSource | undefined>
  getArtwork?(track: MusicTrack): string | undefined
  getExternalLinks?(track: MusicTrack): string[]
}
