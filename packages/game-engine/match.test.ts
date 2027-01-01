import { test as builtin } from 'node:test'
const test = (globalThis as { test?: typeof builtin }).test ?? builtin
import assert from 'node:assert/strict'
import { bluffScore, createGame, expire, join, move, preferenceScore, project } from './index.ts'
import { deck } from './deck.ts'
import type { Settings } from '../shared/index.ts'
import { catalog } from '../music-provider/index.ts'
const settings: Settings = { mode: 'Taste Duel', rounds: 3, seconds: 60, genre: 'Roulette' }
const tracks = catalog.tracks
function start(s = settings) {
  let g = join(
    createGame(
      s,
      deck(s, () => 0),
    ),
  )
  for (const seat of [0, 1] as const) g = move(g, seat, { type: 'ready' }, 1, tracks)
  return expire(move(g, 0, { type: 'start' }, 2, tracks), 3002)
}
test('worked five round match 5–7, both orders, private hands and ballots', () => {
  let g = start({ ...settings, rounds: 5 })
  const expected = [
    [1, 1],
    [1, 3],
    [2, 4],
    [4, 5],
    [5, 7],
  ]
  for (const [i, row] of ['AABA', 'BBAB', 'ABBA', 'BAAA', 'BABB'].entries()) {
    const t = g.deadline - 1000
    const ids = [i * 2, i * 2 + 1]
    const before = project(g, 0)
    g = move(g, 1, { type: 'hand', ids: [ids[1]] }, t, tracks)
    assert.deepEqual(before, project(g, 0))
    assert.throws(() => move(g, 1, { type: 'hand', ids: [ids[0]] }, t, tracks))
    g = move(g, 0, { type: 'hand', ids: [ids[0]] }, t, tracks)
    assert.deepEqual(project(g, 1).cards.flat(), ids)
    g = expire(g, t + 1400)
    for (const s of [0, 1] as const) g = move(g, s, { type: 'heard' }, t + 2000, tracks)
    const [a, b, c, d] = [...row].map((k) => ids[Number(k === 'B')])
    const hidden = project(g, 1)
    g = move(g, 0, { type: 'vote', pick: a, predict: c }, t + 3000, tracks)
    assert.deepEqual(hidden, project(g, 1))
    g = move(g, 1, { type: 'vote', pick: b, predict: d }, t + 3000, tracks)
    assert.deepEqual(g.scores, expected[i])
    g = expire(g, g.deadline)
    if (i !== 4) g = expire(g, g.deadline)
  }
  assert.equal(g.phase, 'MATCH_RESULTS')
  for (const s of [0, 1] as const) g = move(g, s, { type: 'rematch' }, g.deadline, tracks)
  assert.equal(g.phase, 'READY')
  assert.deepEqual(g.scores, [0, 0])
})
test('genre and scene examples 2–1 and 2–2', () => {
  for (const [rows, expected] of [
    [
      ['AAAB', 'BBAA', 'ABAB'],
      [2, 1],
    ],
    [
      ['BBBA', 'AABA', 'ABAB'],
      [2, 2],
    ],
  ] as const) {
    const totals = [0, 0]
    for (const row of rows) {
      const [pick, b, predict, d] = [...row].map((c) => Number(c === 'B'))
      const earned = preferenceScore(
        [0, 1],
        [
          { type: 'vote', pick, predict },
          { type: 'vote', pick: b, predict: d },
        ],
      )
      earned.forEach((n, i) => (totals[i] += n))
    }
    assert.deepEqual(totals, expected)
  }
})
test('selection, vote and collision defaults yield 2–2 draw', () => {
  let g = start()
  assert.throws(() => move(g, 0, { type: 'vote', pick: 1 }, 4000, tracks))
  assert.throws(() => move(g, 1, { type: 'hand', ids: [1] }, g.deadline, tracks))
  g = move(g, 0, { type: 'hand', ids: [0] }, 4000, tracks)
  g = expire(g, g.deadline)
  assert.deepEqual(g.history[0].cards, [])
  assert.deepEqual(g.scores, [2, 0])
  g = expire(g, g.deadline)
  g = expire(g, g.deadline)
  for (const s of [0, 1] as const)
    g = move(g, s, { type: 'hand', ids: [s] }, g.deadline - 1, tracks)
  g = expire(g, g.deadline)
  for (const s of [0, 1] as const) g = move(g, s, { type: 'heard' }, g.deadline - 1, tracks)
  g = move(g, 1, { type: 'vote', pick: 0, predict: 1 }, g.deadline - 1, tracks)
  g = expire(g, g.deadline)
  assert.deepEqual(g.history[1].votes, [])
  g = expire(g, g.deadline)
  g = expire(g, g.deadline)
  for (const s of [0, 1] as const)
    g = move(g, s, { type: 'hand', ids: [4] }, g.deadline - 1, tracks)
  g = expire(g, g.deadline)
  assert.equal(g.phase, 'MATCH_RESULTS')
  assert.deepEqual(g.scores, [2, 2])
})
test('bluff example 3–3, hidden markers and valid guesses', () => {
  let g = start({ ...settings, mode: 'Two Truths & a Track', seconds: 150 })
  assert.throws(() => move(g, 0, { type: 'hand', ids: [0, 0, 1], fake: 0 }, 4000, tracks))
  const expected = [
    [2, 0],
    [3, 1],
    [3, 3],
  ]
  for (let i = 0; i < 3; i++) {
    const n = 6 * i
    for (const s of [0, 1] as const) {
      const id = n + 3 * s
      g = move(g, s, { type: 'hand', ids: [id, id + 1, id + 2], fake: id }, g.deadline - 1, tracks)
    }
    assert.ok(!JSON.stringify(project(g, 0).cards).includes('fake'))
    g = expire(g, g.deadline)
    for (const s of [0, 1] as const) g = move(g, s, { type: 'heard' }, g.deadline - 1, tracks)
    g = move(g, 0, { type: 'vote', pick: n + (i === 2 ? 4 : 3) }, g.deadline - 1, tracks)
    g = move(g, 1, { type: 'vote', pick: n + (i === 0 ? 1 : 0) }, g.deadline - 1, tracks)
    assert.deepEqual(g.scores, expected[i])
    g = expire(g, g.deadline)
    g = expire(g, g.deadline)
  }
  assert.deepEqual(bluffScore([false, false]), [1, 1])
})
test('fixed genre restriction and unique scene deck', () => {
  const g = start({ ...settings, mode: 'Genre Wars', genre: 'Folk' })
  assert.throws(() => move(g, 0, { type: 'hand', ids: [0] }, 4000, tracks))
  assert.equal(move(g, 0, { type: 'hand', ids: [1] }, 4000, tracks).done[0], true)
  assert.equal(new Set(deck({ ...settings, mode: 'Set the Scene', rounds: 7 }, () => 0)).size, 7)
})
