import { test as builtin } from 'node:test'
import assert from 'node:assert/strict'
import { references, songs, remember, introduction, trackFor, type Tape } from '../web/app/music.ts'
import { normalizeRecording } from '../../packages/music-provider/remote.ts'
const test = (globalThis as { test?: typeof builtin }).test ?? builtin
test('library stores released references and credit without media URLs, preserves legacy IDs', () => {
  const t = normalizeRecording({
    id: 'a36b3119-0c33-41f9-a8d3-08031d809bca',
    title: 'Music',
    'artist-credit': [{ name: 'Artist' }],
  })!
  remember([t])
  const tape: Tape = {
    players: [
      { name: 'Ada', avatar: 1 },
      { name: 'Ravi', avatar: 2 },
    ],
    seat: 0,
    match: 'm',
    scores: [2, 0],
    settings: { mode: 'Taste Duel', seconds: 60, genre: 'Roulette', rounds: 3 },
    history: [
      {
        cards: [[0], [t.id]],
        reason: 'Played',
        points: [2, 0],
        votes: [],
        fakes: [],
        challenge: '',
      },
    ],
  }
  assert.deepEqual(songs(tape), [0, t.id])
  assert.equal(introduction(t.id, [tape]), 'Ravi · Taste Duel · Round 1')
  assert.equal(trackFor(0)?.title, 'Night Bus')
  const data = JSON.stringify(references([t.id], [tape]))
  assert.ok(!data.includes('https:'))
  const rows = JSON.parse(data)
  assert.equal(rows.length, 1)
  assert.equal(rows[0].providerId, t.providerId)
  assert.equal(references([], []).length, 0)
})
