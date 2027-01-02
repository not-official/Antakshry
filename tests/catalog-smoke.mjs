// Explicit, opt-in live check. Never run as part of deterministic CI.
import { search } from '../apps/server/music.ts'
import { setTimeout as wait } from 'node:timers/promises'
const names = process.argv.slice(2, 14)
if (!names.length) throw Error('Supply one to twelve artist names')
for (const q of names) {
  const params = new URLSearchParams({ source: 'musicbrainz', by: 'artist', q })
  try {
    const result = await search(params)
    const first = result.tracks[0]
    console.log(
      JSON.stringify({
        q,
        pageSize: result.tracks.length,
        title: first?.title,
        credit: first?.artist,
      }),
    )
  } catch (error) {
    console.log(JSON.stringify({ q, error: error.message }))
  }
  await wait(1800)
}
