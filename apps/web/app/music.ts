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
