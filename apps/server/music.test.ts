import { test as builtin } from 'node:test'
import assert from 'node:assert/strict'
import {
  MusicBrainz,
  normalizeFile,
  normalizeRecording,
  Commons,
} from '../../packages/music-provider/remote.ts'
import { paced, searchParams } from './music.ts'
const test = (globalThis as { test?: typeof builtin }).test ?? builtin
const record = {
  id: 'a36b3119-0c33-41f9-a8d3-08031d809bca',
  title: 'संगीत',
  'artist-credit': [{ name: 'Test' }],
  releases: [{ title: 'Album', date: '2010' }],
}
test('catalog normalization preserves Unicode, deduplicates recordings and never grants audio or artwork', async () => {
  const provider = new MusicBrainz(async (u) => {
    assert.equal(u.searchParams.get('query'), 'artist:"संगीत"')
    return { count: 20, recordings: [record, record, {}] }
  })
  const { tracks, next } = await provider.searchTracks({ query: 'संगीत', by: 'artist' })
  assert.equal(next, 12)
  assert.equal(tracks.length, 1)
  assert.equal(tracks[0].title, record.title)
  assert.equal(tracks[0].year, 2010)
  assert.equal(tracks[0].artworkUrl, undefined)
  assert.equal(tracks[0].license.audioAllowed, false)
  assert.equal(tracks[0].playback, 'external')
  assert.equal(normalizeRecording({}), undefined)
})
test('invalid searches, provider busy responses and throttling', async () => {
  for (const q of ['', 'x', '!@#'])
    assert.equal(searchParams.safeParse({ source: 'commons', q }).success, false)
  const load = paced(
    async () => new Response(null, { status: 429, headers: { 'Retry-After': '10' } }),
  )
  const url = new URL('https://example.org')
  await assert.rejects(load(url), /busy/)
  await assert.rejects(load(url), /Too many/)
  await assert.rejects(
    new Commons(async () => ({ error: {} })).searchTracks({ query: 'song' }),
    /busy/,
  )
})
test('reject unlicensed files and arbitrary URLs, retain credit without persisting playback links', async () => {
  const info = {
    url: 'https://upload.wikimedia.org/wikipedia/commons/a/ab/song.ogg',
    duration: 60,
    mime: 'application/ogg',
    size: 100000,
    extmetadata: {
      Credit: { value: '<span class="int-own-work">Own work</span>' },
      LicenseShortName: { value: 'CC0' },
      LicenseUrl: { value: 'https://creativecommons.org/publicdomain/zero/1.0/' },
      Artist: { value: '<b>Artist</b>' },
    },
  }
  const page = { pageid: 42, title: 'File:Song.ogg', imageinfo: [info] }
  const track = normalizeFile(page)!.track
  assert.equal(track.artist, 'Artist')
  assert.ok(!JSON.stringify(track).includes('upload.wikimedia'))
  const provider = new Commons(async () => ({ query: { pages: [page] } }))
  assert.equal((await provider.getPlaybackSource(track))?.url, info.url)
  for (const url of [
    'https://localhost/file.ogg',
    'https://upload.wikimedia.org.example.com/a.wav',
  ])
    assert.equal(normalizeFile({ ...page, imageinfo: [{ ...info, url }] }), undefined)
  info.extmetadata.LicenseShortName.value = 'CC BY-NC'
  assert.equal(await provider.getPlaybackSource(track), undefined)
})
