import { useContext, useEffect, useState } from 'react'
import { Search, History, Disc3, X, Check } from 'lucide-react'
import { catalog, type MusicSearchResult } from '../../../packages/music-provider/index.ts'
import { remember, trackFor } from './music'
import { Tracks, songs, type Library } from './library'
import { AudioDeck, Volume } from './audio'

type Tab = 'Catalog' | 'Open audio' | 'Library' | 'Demos'
type Props = {
  genre: string
  used: number[]
  chosen: number[]
  pick: (id: number) => void
  lib: Library
  pass: boolean
}
const tabs: Tab[] = ['Catalog', 'Open audio', 'Library', 'Demos']
const recentKey = 'musicSearches'
export function Discovery({ genre, used, chosen, pick, lib, pass }: Props) {
  const deck = useContext(AudioDeck)
  const [tab, change] = useState<Tab>(genre ? 'Demos' : 'Catalog')
  const [input, set] = useState(''),
    [by, field] = useState(''),
    [offset, page] = useState(0)
  const [next, more] = useState<number>(),
    [ids, results] = useState<number[]>([])
  const [busy, loading] = useState(false),
    [error, report] = useState(''),
    [retry, attempt] = useState(0)
  const [clean, filter] = useState(true),
    [alt, setAlternative] = useState(false)
  const [recent, setRecent] = useState<string[]>(() =>
    pass ? [] : JSON.parse(localStorage.getItem(recentKey) || '[]'),
  )
  const [refresh, checking] = useState(false)
  const query = input.trim()
  const remote = tab === 'Catalog' || tab === 'Open audio'
  const source = tab === 'Open audio' ? 'commons' : alt ? 'wikidata' : 'musicbrainz'
  function reset() {
    deck?.stop()
    page(0)
    results([])
    more(undefined)
    report('')
  }
  function search(text: string) {
    if (text.trim() !== query) reset()
    set(text)
  }
  useEffect(() => {
    if (!remote || query.length < 2) {
      loading(false)
      return
    }
    const control = new AbortController()
    loading(true)
    report('')
    const timeout = setTimeout(async () => {
      try {
        const params = new URLSearchParams({ q: query, source, offset: String(offset) })
        if (by && source !== 'commons') params.set('by', by)
        const res = await fetch('/api/music?' + params, {
          signal: control.signal,
          cache: 'no-store',
        })
        const data: MusicSearchResult & { error?: string } = await res.json()
        if (!res.ok) throw Error(data.error || 'Search failed')
        if (control.signal.aborted) return
        remember(data.tracks)
        results((prev) => [...new Set([...(offset ? prev : []), ...data.tracks.map((t) => t.id)])])
        more(data.next)
      } catch (e) {
        if (!control.signal.aborted) report(e instanceof Error ? e.message : 'Catalog unavailable')
      } finally {
        if (!control.signal.aborted) loading(false)
      }
    }, 320)
    return () => {
      control.abort()
      clearTimeout(timeout)
    }
  }, [query, offset, by, retry, source, remote])
  const localIds =
    tab === 'Demos'
      ? catalog.search(query, genre).map((t) => t.id)
      : [...new Set([...lib.saved, ...lib.tapes.flatMap((t) => songs(t).reverse())])].filter(
          (id) => {
            const t = trackFor(id)
            return (
              t &&
              [t.title, t.artist, t.album].join(' ').toLowerCase().includes(query.toLowerCase())
            )
          },
        )
  const tracks = (remote ? ids : localIds).filter(
    (id) => !used.includes(id) && (!clean || !trackFor(id)?.explicit),
  )
  async function select(id: number) {
    const t = trackFor(id)
    if (tab === 'Library' && t && t.provider !== 'demo') {
      checking(true)
      try {
        const response = await fetch(
          '/api/music/track?' + new URLSearchParams({ source: t.provider, id: t.providerId }),
          { cache: 'no-store' },
        )
        if (!response.ok) throw Error()
        const current = await response.json()
        if (current.id !== id) throw Error()
        remember([current])
      } catch {
        report('Could not verify this saved track. Try selecting it again.')
        return
      } finally {
        checking(false)
      }
    }
    if (!pass && remote && query.length >= 2) {
      const updated = [query, ...recent.filter((item) => item !== query)].slice(0, 5)
      setRecent(updated)
      localStorage.setItem(recentKey, JSON.stringify(updated))
    }
    pick(id)
  }
  return (
    <section className="discovery" aria-label="Find music">
      <div className="finder">
        <Search size={19} />
        <input
          type="search"
          aria-label="Find a song"
          autoComplete="off"
          maxLength={100}
          placeholder={
            tab === 'Open audio' ? 'Try music, guitar or piano…' : 'Song, artist or album…'
          }
          value={input}
          onChange={(e) => search(e.target.value)}
        />
        {tab === 'Catalog' && (
          <select
            aria-label="Search by"
            value={by}
            onChange={(e) => {
              reset()
              field(e.target.value)
            }}
          >
            <option value="">All</option>
            <option value="artist">Artist</option>
            <option value="album">Album</option>
            <option value="track">Title</option>
          </select>
        )}
      </div>
      {!genre && (
        <div className="sources">
          {tabs.map((t) => (
            <button
              key={t}
              aria-pressed={tab === t}
              onClick={() => {
                if (tab !== t) {
                  reset()
                  change(t)
                  set('')
                }
              }}
            >
              {t}
            </button>
          ))}
        </div>
      )}
      <div className="filters">
        {genre ? (
          <small>Verified {genre} demos</small>
        ) : tab === 'Catalog' ? (
          <button
            aria-label={alt ? 'Wikidata. Switch to MusicBrainz' : 'MusicBrainz. Switch to Wikidata'}
            onClick={() => {
              reset()
              setAlternative(!alt)
            }}
          >
            {alt ? 'Wikidata' : 'MusicBrainz'} ⇄
          </button>
        ) : (
          <small>
            {tab === 'Open audio'
              ? 'Commons · CC0'
              : tab === 'Library'
                ? 'Favorites & recent'
                : 'Local synth'}
          </small>
        )}
        <button aria-pressed={clean} onClick={() => filter(!clean)}>
          {clean && <Check size={14} />} Hide marked explicit
        </button>
      </div>
      {remote && (
        <small className="hint">
          {tab === 'Catalog'
            ? 'External listening only. Switch to Open audio to play here.'
            : 'Original uploads marked CC0. Some keywords return no eligible files.'}{' '}
          Unrated tracks may appear.
        </small>
      )}
      {remote && query.length < 2 ? (
        <div className="suggest">
          {recent.length > 0 && (
            <>
              <div className="row">
                <History size={16} /> Recent picks
                <button
                  aria-label="Clear recent searches"
                  onClick={() => {
                    setRecent([])
                    localStorage.removeItem(recentKey)
                  }}
                >
                  <X size={16} />
                </button>
              </div>
              {recent.map((t) => (
                <button key={t} onClick={() => search(t)}>
                  {t}
                </button>
              ))}
            </>
          )}
          <div className="recordHint">
            <Disc3 />
            <strong>{tab === 'Catalog' ? 'What’s your move?' : 'Dig for open recordings'}</strong>
            <small>Enter two or more characters.</small>
          </div>
          {tab === 'Open audio' &&
            ['music', 'piano', 'guitar'].map((t) => (
              <button key={t} onClick={() => search(t)}>
                {t}
              </button>
            ))}
        </div>
      ) : (
        <>
          {tracks.length > 0 && (
            <Tracks ids={tracks} chosen={chosen} pick={select} library={pass ? undefined : lib} />
          )}
          {busy && (
            <div role="status" className="loading">
              Searching…
              <i />
              <i />
              <i />
            </div>
          )}
          {refresh && <p role="status">Verifying recording…</p>}
          {error ? (
            <div role="alert">
              <p>{error}</p>
              {tab === 'Catalog' && (
                <p>Switch the catalog above to try {alt ? 'MusicBrainz' : 'Wikidata'}.</p>
              )}
              {remote && (
                <button className="link" onClick={() => attempt(retry + 1)}>
                  Retry search
                </button>
              )}
            </div>
          ) : (
            !busy &&
            !tracks.length && (
              <p role="status">
                {tab === 'Library'
                  ? 'Save a discovery or complete a match first.'
                  : 'No eligible tracks. Try another title, artist or source.'}
              </p>
            )
          )}
          {next !== undefined && !busy && !error && (
            <button className="link" onClick={() => page(next)}>
              Load more
            </button>
          )}
        </>
      )}
      <Volume />
    </section>
  )
}
