import { genres } from '../shared/index.ts'
export type Track = {
  id: number
  title: string
  artist: string
  album: string
  genre: string
  year: number
}
export interface MusicProvider {
  tracks: Track[]
  search(query: string, genre: string): Track[]
  lookup(id: number): Track | undefined
}
const names = [
  'Night Bus',
  'Rain on Patan',
  'Blue Kite',
  'Copper Sky',
  'Paper Moon',
  'Afterglow',
  'River Steps',
  'Low Brass',
  'Juniper',
  'First Light',
  'Glass Road',
  'Signal Fire',
  'Side Street',
  'Red Sand',
  'Saffron',
  'Lime Tree',
  'Open Gate',
  'Unbound',
  'Iris',
  'Violet Haze',
  'Neon Map',
  'Lost Taxi',
  'Cotton',
  'Hill Station',
  'Pearl',
  'Sleet',
  'Fire Escape',
  'Ink',
  'Noon',
  'Monsoon Radio',
  'Late Checkout',
  'Sea Glass',
  'Palm',
  'Tea Leaves',
  'Gold Dust',
  'Rose Lane',
  'Black Ice',
  'Fern',
  'Kite Lines',
  'Red Clay',
]
const artists = [
  'NILA / 09',
  'Banyan Club',
  'The Indigo Trio',
  'Mira V',
  'Tape Theory',
  'Kora Lane',
  'Taal & Tide',
  'Dusk Assembly',
  'Sonic Chai',
  'Naya Flux',
  'Echo Bazaar',
  'Pink Metro',
  'Kite Union',
]
const albums = [
  'Ring Road',
  'Postcards',
  'Side B',
  'Second Summer',
  'Soft Static',
  'Midnight Club',
  'Terrace Sessions',
  'Last Train',
]
export class MockMusicProvider implements MusicProvider {
  tracks = names.map((title, id) => ({
    id,
    title,
    artist: artists[id % artists.length],
    genre: genres[id % 5],
    album: albums[Math.floor(id / 5)],
    year: 2018 + ((id * 7) % 9),
  }))
  lookup(id: number) {
    return this.tracks[id]
  }
  search(query: string, genre: string) {
    return this.tracks.filter(
      (t) =>
        (!genre || genre === t.genre) &&
        [t.title, t.album, t.artist].join(' ').toLowerCase().includes(query.trim().toLowerCase()),
    )
  }
}
export const catalog = new MockMusicProvider()
