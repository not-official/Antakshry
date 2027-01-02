import { Readable } from 'node:stream'
import type { ReadableStream } from 'node:stream/web'
import { pipeline } from 'node:stream/promises'
import { z } from 'zod'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { setTimeout as wait } from 'node:timers/promises'
import {
  MusicProviderError,
  type MusicTrack,
  type MusicSearchResult,
} from '../../packages/music-provider/types.ts'
import { Commons, MusicBrainz, Wikidata, type Load } from '../../packages/music-provider/remote.ts'

export const searchParams = z
  .object({
    q: z
      .string()
      .trim()
      .min(2)
      .max(100)
      .regex(/[\p{L}\p{N}]/u),
    source: z.enum(['musicbrainz', 'commons', 'wikidata']),
    by: z.enum(['artist', 'album', 'track']).optional(),
    offset: z.coerce.number().int().min(0).max(600).default(0),
  })
  .strict()
export function paced(fetcher: typeof fetch = fetch): Load {
  let next = 0
  return async (url, signal) => {
    const delay = Math.max(0, next - Date.now())
    if (delay > 4000) throw new MusicProviderError('Too many requests. Wait a few seconds.', 429)
    next = Date.now() + delay + 1100
    if (delay) await wait(delay, undefined, { signal })
    const timeout = AbortSignal.timeout(9000)
    const response = await fetcher(url, {
      redirect: 'error',
      signal: signal ? AbortSignal.any([timeout, signal]) : timeout,
      headers: {
        'User-Agent': 'Antakshry/0.4 (https://github.com/not-official/Antakshry)',
        Accept: 'application/json',
      },
    })
    if (!response.ok) {
      const seconds = Number(response.headers.get('retry-after'))
      if (seconds > 0) next = Math.max(next, Date.now() + seconds * 1000)
      throw new MusicProviderError(
        'Catalog busy. Try again shortly.',
        response.status === 429 ? 429 : 503,
      )
    }
    return response.json()
  }
}
const wikimedia = paced()
const providers = {
  musicbrainz: new MusicBrainz(paced()),
  commons: new Commons(wikimedia),
  wikidata: new Wikidata(wikimedia),
}
const records = new Map<number, MusicTrack>()
export function resolveTrack(id: number) {
  return records.get(id)
}
export function register(tracks: MusicTrack[]) {
  for (const t of tracks) {
    const old = records.get(t.id)
    if (old && (old.provider !== t.provider || old.providerId !== t.providerId))
      throw new MusicProviderError('Ambiguous recording')
    if (records.size >= 8000) records.delete(records.keys().next().value!)
    records.set(t.id, t)
  }
}
const cache = new Map<string, { until: number; result: MusicSearchResult }>()
export async function search(params: URLSearchParams, signal?: AbortSignal) {
  const parsed = searchParams.safeParse(Object.fromEntries(params))
  if (!parsed.success)
    throw new MusicProviderError('Enter 2–100 characters and select a catalog.', 400)
  const { source, q, by, offset } = parsed.data
  const key = JSON.stringify(parsed.data)
  const hit = cache.get(key)
  if (hit && hit.until > Date.now()) {
    register(hit.result.tracks)
    return hit.result
  }
  let result: MusicSearchResult
  for (let retry = 0; ; retry++) {
    try {
      result = await providers[source].searchTracks({ query: q, by, offset, signal })
      break
    } catch (e) {
      if (retry >= 1 || !(e instanceof MusicProviderError) || e.status !== 503) throw e
      await wait(1200, undefined, { signal })
    }
  }
  register(result.tracks)
  if (cache.size >= 128) cache.delete(cache.keys().next().value!)
  cache.set(key, { until: Date.now() + 300000, result })
  return result
}
export async function musicRequest(req: IncomingMessage, res: ServerResponse, url: URL) {
  res.setHeader('Cache-Control', 'private, no-store')
  res.setHeader('Content-Type', 'application/json')
  const controller = new AbortController()
  res.on('close', () => controller.abort())
  try {
    if (req.method !== 'GET') throw new MusicProviderError('Use GET', 405)
    if (url.pathname === '/api/music') {
      res.end(JSON.stringify(await search(url.searchParams, controller.signal)))
      return
    }
    const id = url.searchParams.get('id') || ''
    if (url.pathname === '/api/music/audio') {
      const file = await providers.commons.file(id)
      if (!file) throw new MusicProviderError('Audio unavailable', 404)
      const range = req.headers.range
      if (range && !/^bytes=\d{1,10}-\d{0,10}$/.test(range))
        throw new MusicProviderError('Invalid range', 416)
      const upstream = await fetch(file.url, {
        redirect: 'error',
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(120000)]),
        headers: {
          'User-Agent': 'Antakshry/0.4 (https://github.com/not-official/Antakshry)',
          ...(range ? { Range: range } : {}),
        },
      })
      const type = upstream.headers.get('content-type') || ''
      const size = Number(upstream.headers.get('content-length'))
      if (
        ![200, 206].includes(upstream.status) ||
        !upstream.body ||
        !size ||
        size > 70000000 ||
        !/^(audio\/(x-)?(ogg|flac|mpeg|wav|opus)|application\/ogg)(;|$)/i.test(type)
      ) {
        await upstream.body?.cancel()
        throw new MusicProviderError('Audio unavailable', 502)
      }
      res.statusCode = upstream.status
      res.setHeader('Content-Type', type)
      res.setHeader('Content-Length', size)
      res.setHeader('Accept-Ranges', 'bytes')
      res.setHeader('X-Content-Type-Options', 'nosniff')
      const contentRange = upstream.headers.get('content-range')
      if (contentRange) res.setHeader('Content-Range', contentRange)
      await pipeline(Readable.fromWeb(upstream.body as ReadableStream<Uint8Array>), res)
      return
    }
    const source = z
      .enum(['musicbrainz', 'commons', 'wikidata'])
      .safeParse(url.searchParams.get('source'))
    if (url.pathname !== '/api/music/track' || !source.success)
      throw new MusicProviderError('Unknown recording', 404)
    const track = await providers[source.data].getTrack(id)
    if (!track) throw new MusicProviderError('Track unavailable', 404)
    register([track])
    res.end(JSON.stringify(track))
  } catch (err) {
    if (res.destroyed || res.headersSent) return
    const e =
      err instanceof MusicProviderError
        ? err
        : new MusicProviderError('Could not reach this catalog. Retry or use demos.')
    res.statusCode = e.status
    res.end(JSON.stringify({ error: e.message }))
  }
}
