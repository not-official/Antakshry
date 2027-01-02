import { createHash } from 'node:crypto'
import { z } from 'zod'
import {
  MusicProviderError,
  type MusicTrack,
  type MusicSearchOptions,
  type MusicProvider,
  type MusicProviderCapabilities,
} from './types.ts'

export type Load = (url: URL, signal?: AbortSignal) => Promise<unknown>
const licenseUrl = 'https://creativecommons.org/publicdomain/zero/1.0/'
function identity(provider: MusicTrack['provider'], providerId: string) {
  // Reserve 0–39 for legacy saves. A 48-bit integer fits the wire format without rounding.
  const id =
    parseInt(
      createHash('sha256')
        .update(provider + ':' + providerId)
        .digest('hex')
        .slice(0, 12),
      16,
    ) + 1000
  return { id, provider, providerId }
}
function metadata(
  provider: 'musicbrainz' | 'wikidata',
  providerId: string,
  title: string,
  artist: string,
  album = '',
  releaseDate?: string,
): MusicTrack {
  const name = provider === 'musicbrainz' ? 'MusicBrainz' : 'Wikidata'
  const source =
    provider === 'musicbrainz'
      ? 'https://musicbrainz.org/recording/'
      : 'https://www.wikidata.org/wiki/'
  const explicit = /\bexplicit\b/i.test(title + ' ' + album) ? true : undefined
  return {
    ...identity(provider, providerId),
    title,
    artist,
    album,
    genre: '',
    year: Number(releaseDate?.slice(0, 4)) || 0,
    releaseDate,
    explicit,
    playback: 'external',
    license: { name: 'CC0 metadata only', url: licenseUrl, attribution: name, audioAllowed: false },
    externalLinks: [
      source + providerId,
      'https://www.youtube.com/results?search_query=' + encodeURIComponent(artist + ' ' + title),
    ],
  }
}
const label = z.string().trim().min(1).max(400)
const recording = z.object({
  id: z.uuid(),
  title: label,
  length: z.number().positive().nullable().optional(),
  'artist-credit': z.array(z.object({ name: label, joinphrase: z.string().optional() })).min(1),
  releases: z.array(z.object({ title: label, date: z.string().optional() })).optional(),
  isrcs: z.array(z.string()).optional(),
  'first-release-date': z.string().optional(),
})
export function normalizeRecording(input: unknown) {
  const parsed = recording.safeParse(input)
  if (!parsed.success) return
  const r = parsed.data,
    release = r.releases?.[0]
  const artist = r['artist-credit']
    .map((c) => c.name + (c.joinphrase ?? ''))
    .join('')
    .trim()
  return {
    ...metadata(
      'musicbrainz',
      r.id,
      r.title,
      artist,
      release?.title,
      r['first-release-date'] || release?.date,
    ),
    durationMs: r.length ?? undefined,
    isrc: r.isrcs?.[0],
  }
}
function unique(tracks: (MusicTrack | undefined)[]) {
  const byId = new Map<number, MusicTrack>()
  for (const track of tracks) if (track && !byId.has(track.id)) byId.set(track.id, track)
  return [...byId.values()]
}
const fields = { artist: 'artist', album: 'release', track: 'recording' }
export class MusicBrainz implements MusicProvider {
  load: Load
  constructor(load: Load) {
    this.load = load
  }
  getCapabilities(): MusicProviderCapabilities {
    return { audio: false, artwork: false, searchBy: ['track', 'artist', 'album'] }
  }
  async searchTracks({ query, by, offset = 0, signal }: MusicSearchOptions) {
    const phrase = '"' + query.replace(/["\\]/g, ' ') + '"'
    const expression = by
      ? fields[by] + ':' + phrase
      : ['recording', 'artist', 'release'].map((k) => k + ':' + phrase).join(' OR ')
    const url = new URL('https://musicbrainz.org/ws/2/recording')
    url.search = new URLSearchParams({
      query: expression,
      fmt: 'json',
      limit: '12',
      offset: String(offset),
    }).toString()
    const d = z
      .object({ count: z.number(), recordings: z.array(z.unknown()) })
      .parse(await this.load(url, signal))
    return {
      tracks: unique(d.recordings.map(normalizeRecording)),
      next: d.count > offset + 12 ? offset + 12 : undefined,
    }
  }
  async getTrack(id: string) {
    if (!z.uuid().safeParse(id).success) return
    return normalizeRecording(
      await this.load(
        new URL(
          'https://musicbrainz.org/ws/2/recording/' + id + '?inc=artists+releases+isrcs&fmt=json',
        ),
      ),
    )
  }
}
const page = z.object({
  pageid: z.number().int().positive(),
  title: label,
  imageinfo: z
    .array(
      z.object({
        url: z.string(),
        mime: z.string(),
        size: z.number().positive().max(70000000),
        duration: z.number().min(10).max(900),
        extmetadata: z.record(z.string(), z.object({ value: z.string() })),
      }),
    )
    .min(1),
})
export function normalizeFile(raw: unknown) {
  const parsed = page.safeParse(raw)
  if (!parsed.success) return
  const { pageid, title, imageinfo } = parsed.data
  const { url, mime, duration, extmetadata: m } = imageinfo[0]
  if (
    m.LicenseShortName?.value !== 'CC0' ||
    !/^https?:\/\/creativecommons\.org\/publicdomain\/zero\/1\.0\/(deed(\.[\w-]+)?)?$/.test(
      m.LicenseUrl?.value || '',
    ) ||
    !m.Credit?.value.includes('int-own-work')
  )
    return
  if (
    !/^(application\/ogg|audio\/(ogg|flac|mpeg|wav|x-wav|opus))$/.test(mime) ||
    !/^https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\/[a-f0-9]\/[a-f0-9]{2}\/[^/?#\\]+\.(ogg|oga|opus|flac|mp3|wav)(\?[^#]*)?$/i.test(
      url,
    )
  )
    return
  const artist = m.Artist?.value
    .replace(/<[^>]*>/g, '')
    .replace(/&amp;/g, '&')
    .trim()
    .slice(0, 180)
  if (
    !artist ||
    /unknown|anonymous/i.test(artist) ||
    /\b(cover|remix|sampled|karaoke|anthem|arrangement)\b/i.test(
      title + ' ' + m.ImageDescription?.value,
    )
  )
    return
  const name = title.replace(/^File:/, '').replace(/\.[^.]+$/, '')
  const track: MusicTrack = {
    ...identity('commons', String(pageid)),
    title: name,
    artist,
    album: '',
    genre: '',
    year: 0,
    durationMs: Math.round(duration * 1000),
    playback: 'media',
    license: { name: 'CC0 1.0', url: licenseUrl, attribution: artist, audioAllowed: true },
    externalLinks: ['https://commons.wikimedia.org/?curid=' + pageid],
  }
  return { track, url }
}
export class Commons implements MusicProvider {
  load: Load
  constructor(load: Load) {
    this.load = load
  }
  getCapabilities(): MusicProviderCapabilities {
    return { audio: true, artwork: false, searchBy: ['track'] }
  }
  async files(params: Record<string, string>, signal?: AbortSignal) {
    const u = new URL('https://commons.wikimedia.org/w/api.php')
    u.search = new URLSearchParams({
      action: 'query',
      ...params,
      prop: 'imageinfo',
      iiprop: 'url|mime|extmetadata|size',
      iiextmetadatafilter: 'LicenseShortName|LicenseUrl|Artist|Credit|ImageDescription',
      format: 'json',
      formatversion: '2',
    }).toString()
    const d = z
      .object({
        error: z.unknown().optional(),
        query: z.object({ pages: z.array(z.unknown()) }).optional(),
        continue: z.object({ gsroffset: z.number() }).optional(),
      })
      .parse(await this.load(u, signal))
    if (d.error) throw new MusicProviderError('Commons is busy. Retry shortly.')
    return { files: d.query?.pages.map(normalizeFile) || [], next: d.continue?.gsroffset }
  }
  async searchTracks({ query, offset = 0, signal }: MusicSearchOptions) {
    const text = query.replace(/[^\p{L}\p{M}\p{N} ]/gu, ' ').trim()
    if (text.length < 2) throw new MusicProviderError('Enter a music keyword', 400)
    const data = await this.files(
      {
        generator: 'search',
        gsrsearch: 'filetype:audio incategory:"CC-Zero" ' + text,
        gsrnamespace: '6',
        gsrlimit: '30',
        ...(offset ? { gsroffset: String(offset) } : {}),
      },
      signal,
    )
    return { tracks: unique(data.files.map((f) => f?.track)), next: data.next }
  }
  async file(id: string) {
    if (!/^[1-9]\d{0,9}$/.test(id)) return
    return (await this.files({ pageids: id })).files.find((f) => f?.track.providerId === id)
  }
  async getTrack(id: string) {
    return (await this.file(id))?.track
  }
  async getPlaybackSource(t: MusicTrack) {
    if (t.provider !== 'commons') return
    const file = await this.file(t.providerId)
    if (file && file.track.id === t.id) return { kind: 'media' as const, url: file.url }
  }
}
// Only entity identifiers from the Wikidata API enter SPARQL. User text stays in URLSearchParams.
export class Wikidata implements MusicProvider {
  load: Load
  constructor(load: Load) {
    this.load = load
  }
  getCapabilities(): MusicProviderCapabilities {
    return { audio: false, artwork: false, searchBy: ['track', 'artist', 'album'] }
  }
  async searchTracks({ query, by, offset = 0, signal }: MusicSearchOptions) {
    const u = new URL('https://www.wikidata.org/w/api.php')
    u.search = new URLSearchParams({
      action: 'wbsearchentities',
      search: query,
      language: 'en',
      limit: '10',
      format: 'json',
    }).toString()
    const ids = z
      .object({ search: z.array(z.object({ id: z.string().regex(/^Q\d+$/) })) })
      .parse(await this.load(u, signal))
      .search.map((e) => 'wd:' + e.id)
    if (!ids.length) return { tracks: [] }
    const patterns = {
      artist: '?track wdt:P175 ?entity.',
      track: 'BIND(?entity AS ?track)',
      album: '?track wdt:P361 ?entity.',
    }
    const conditions = by ? [patterns[by]] : Object.values(patterns)
    const clauses = conditions
      .map((pattern) => '{ VALUES ?entity { ' + ids.join(' ') + ' } ' + pattern + ' }')
      .join(' UNION ')
    return this.lookup(clauses, offset, signal)
  }
  async getTrack(id: string) {
    if (/^Q\d+$/.test(id))
      return (await this.lookup('VALUES ?track { wd:' + id + ' }', 0)).tracks[0]
  }
  async lookup(clauses: string, offset: number, signal?: AbortSignal) {
    const u = new URL('https://query.wikidata.org/sparql')
    u.search = new URLSearchParams({
      format: 'json',
      query: `SELECT DISTINCT ?track ?trackLabel ?artistLabel WHERE {
 { ${clauses} }
 VALUES ?kind { wd:Q7366 wd:Q134556 wd:Q2188189 wd:Q7302866 }
 ?track wdt:P31 ?kind; wdt:P175 ?artist.
 SERVICE wikibase:label { bd:serviceParam wikibase:language "en,ne,hi". }
 } ORDER BY ?track LIMIT 13 OFFSET ${offset}`,
    }).toString()
    const value = z.object({ value: label })
    const { results } = z
      .object({
        results: z.object({
          bindings: z.array(z.object({ track: value, trackLabel: value, artistLabel: value })),
        }),
      })
      .parse(await this.load(u, signal))
    const tracks = results.bindings.slice(0, 12).map((r) => {
      const id = r.track.value.split('/').pop()
      if (id && /^Q\d+$/.test(id) && !/^Q\d+$/.test(r.trackLabel.value))
        return metadata('wikidata', id, r.trackLabel.value, r.artistLabel.value)
    })
    return { tracks: unique(tracks), next: results.bindings.length > 12 ? offset + 12 : undefined }
  }
}
