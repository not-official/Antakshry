import { register } from './music.ts'
import { normalizeRecording } from '../../packages/music-provider/remote.ts'
import { test as builtin } from 'node:test'
import assert from 'node:assert/strict'
import { createRooms } from './rooms.ts'
import type { Command, Action } from '../../packages/shared/index.ts'
import type { View } from '../../packages/game-engine/index.ts'
const test = (globalThis as { test?: typeof builtin }).test ?? builtin
test('room projection, receipt replay, simultaneous locks, expiry and session ownership', () => {
  let now = 1000
  const rooms = createRooms(() => now)
  function guest(token: string) {
    const messages: { view?: View; error?: string; closed?: string; ack?: string }[] = []
    const conn = rooms.connect((packet) => messages.push(packet))
    let count = 0
    const view = () =>
      messages
        .slice()
        .reverse()
        .find((m) => m.view)?.view as View
    const send = (body: Command, id = 'request-' + ++count) =>
      conn.receive({ token: token.repeat(48), body, id })
    const action = (a: Action): Command => ({
      event: 'move',
      match: view().match,
      phase: view().key,
      seat: view().seat,
      action: a,
    })
    return { send, view, messages, action, disconnect: conn.close }
  }
  const a = guest('a'),
    b = guest('b'),
    c = guest('c')
  a.send({
    event: 'create',
    player: { name: 'Guest A', avatar: 1 },
    settings: { mode: 'Taste Duel', rounds: 3, genre: 'Roulette', seconds: 30 },
  })
  const code = a.view().code
  b.send({ event: 'join', code, player: { name: 'B', avatar: 2 } })
  c.send({ event: 'resume', code })
  assert.equal(c.view(), undefined)
  assert.ok(c.messages.at(-1)?.error)
  for (const p of [a, b]) p.send(p.action({ type: 'ready' }))
  a.send(a.action({ type: 'start' }))
  now += 3000
  rooms.tick()
  const recording = normalizeRecording({
    id: 'a36b3119-0c33-41f9-a8d3-08031d809bca',
    title: 'Private recording',
    'artist-credit': [{ name: 'Artist' }],
  })!
  const aHand = a.action({ type: 'hand', ids: [recording.id] })
  a.send(aHand)
  assert.match(a.messages.at(-1)!.error!, /Unknown/)
  register([recording])
  const before = b.messages.length
  a.send(aHand, 'original')
  assert.equal(b.messages.length, before)
  b.send({ event: 'resume', code })
  assert.ok(!JSON.stringify(b.messages).includes(recording.title))
  a.send(aHand, 'original')
  assert.equal(a.messages.at(-1)?.ack, 'original')
  a.send(aHand)
  assert.equal(a.messages.at(-1)?.error, 'Already locked')
  a.send(a.action({ type: 'hand', ids: [1] }), 'original')
  assert.equal(a.messages.at(-1)?.error, 'Request ID already used')
  b.send(b.action({ type: 'hand', ids: [1] }))
  assert.deepEqual(b.view().cards, [[recording.id], [1]])
  for (const p of [a, b]) assert.ok(JSON.stringify(p.messages).includes(recording.title))
  a.send(aHand, 'original')
  assert.equal(a.messages.at(-1)?.ack, 'original')
  b.disconnect()
  assert.equal(a.view().online[1], false)
  now += 1400
  rooms.tick()
  a.send(a.action({ type: 'heard' }))
  now += 90000
  rooms.tick()
  assert.deepEqual(a.view().scores, [2, 0])
  now += 15000
  rooms.tick()
  now += 3000
  rooms.tick()
  now += 30000
  rooms.tick()
  assert.deepEqual(a.view().scores, [2, 0])
  now += 15000
  rooms.tick()
  now += 3000
  rooms.tick()
  now += 30000
  rooms.tick()
  now += 15000
  rooms.tick()
  assert.equal(a.view().phase, 'MATCH_RESULTS')
  now += 900001
  rooms.tick()
  assert.equal(a.messages.at(-1)?.closed, 'Room expired')
})
