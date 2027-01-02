import type { View } from '../../../packages/game-engine/index.ts'
import { catalog, type MusicTrack } from '../../../packages/music-provider/index.ts'
const known = new Map<number, MusicTrack>()
export const trackFor = (id: number) => catalog.lookup(id) ?? known.get(id)
export function remember(tracks: MusicTrack[]) {
  for (const t of tracks) if (t.id >= 1000) known.set(t.id, t)
}
export function external(t: MusicTrack) {
  return (
    'https://www.youtube.com/results?search_query=' + encodeURIComponent(t.artist + ' ' + t.title)
  )
}
export function sourcePage(t: MusicTrack) {
  const ref = encodeURIComponent(t.providerId)
  if (t.provider === 'musicbrainz') return 'https://musicbrainz.org/recording/' + ref
  if (t.provider === 'commons') return 'https://commons.wikimedia.org/?curid=' + ref
  return 'https://www.wikidata.org/wiki/' + ref
}
export function playable(t?: MusicTrack) {
  return (
    t?.provider === 'commons' &&
    t.license.audioAllowed &&
    t.license.name === 'CC0 1.0' &&
    /^\d+$/.test(t.providerId)
  )
}
export function clock(seconds: number) {
  const n = Math.max(0, Math.floor(seconds))
  return Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0')
}
export type Tape = Pick<View, 'match' | 'history' | 'players' | 'scores' | 'settings' | 'seat'>
export const songs = (t: Tape) => [...new Set(t.history.flatMap((r) => r.cards.flat()))]
export function introduction(id: number, tapes: Tape[]) {
  for (const tape of tapes) {
    const round = tape.history.findIndex((r) => r.cards.some((hand) => hand.includes(id)))
    if (round === -1) continue
    const players = tape.history[round].cards.flatMap((hand, i) =>
      hand.includes(id) ? [tape.players[i].name] : [],
    )
    return players.join(' & ') + ' · ' + tape.settings.mode + ' · Round ' + (round + 1)
  }
}
export function references(saved: number[], tapes: Tape[]) {
  const ids = new Set([...saved, ...tapes.flatMap(songs)])
  return [...ids].flatMap((id) => {
    const track = known.get(id)
    if (!track) return []
    const {
      provider,
      providerId,
      title,
      artist,
      album,
      year,
      genre,
      playback,
      license,
      explicit,
      durationMs,
    } = track
    return [
      {
        id,
        provider,
        providerId,
        title,
        artist,
        album,
        year,
        genre,
        playback,
        explicit,
        durationMs,
        license: {
          name: license.name,
          attribution: license.attribution,
          audioAllowed: license.audioAllowed,
        },
        externalLinks: [],
      },
    ]
  })
}
