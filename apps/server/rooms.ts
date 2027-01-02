import { resolveTrack } from './music.ts'
import type { MusicTrack } from '../../packages/music-provider/types.ts'
import { randomBytes, randomInt } from 'node:crypto'
import { memoryRooms } from '../../packages/database/index.ts'
import { envelope } from '../../packages/shared/index.ts'
import type { Player, Seat, Command } from '../../packages/shared/index.ts'
import { catalog } from '../../packages/music-provider/index.ts'
import { createGame, expire, join, move, project } from '../../packages/game-engine/index.ts'
import type { Game, View } from '../../packages/game-engine/index.ts'
import { deck, shuffle } from '../../packages/game-engine/deck.ts'
type Client = {
  send: (packet: object) => void
  token?: string
  room?: Room
  count: number
  since: number
}
interface Room {
  code: string
  id: string
  players: Player[]
  tokens: string[]
  clients: Set<Client>
  music: Map<number, MusicTrack>
  game: Game
  pass: boolean
  active: number
}
const alphabet = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
const makeCode = () =>
  Array.from({ length: 5 }, () => alphabet[randomInt(alphabet.length)]).join('')
function activeSeat(room: Room, c: Client): Seat {
  if (room.pass)
    return room.game.done[0] &&
      !room.game.done[1] &&
      !['READY', 'MATCH_RESULTS', 'ROUND_RESULTS'].includes(room.game.phase)
      ? 1
      : 0
  return room.tokens[0] === c.token ? 0 : 1
}
export function createRooms(clock = Date.now) {
  const rooms = memoryRooms<Room>()
  const roomsSize = () => Array.from(rooms.entries()).length
  const seen = new Map<string, { time: number; body: string }>()
  function publish(r: Room, only?: Client) {
    const online = r.tokens.map((token) => [...r.clients].some((c) => c.token === token))
    for (const c of only ? [only] : r.clients) {
      const view: View = {
        ...project(r.game, activeSeat(r, c)),
        players: r.players,
        code: r.code,
        online,
        pass: r.pass,
        now: clock(),
        match: r.id + '-' + r.game.serial,
      }
      // Derive the metadata allowlist from the seat projection, never the raw hands.
      const ids = new Set([
        ...view.cards.flat(),
        ...view.history.flatMap((round) => round.cards.flat()),
        ...(view.mine ?? []),
      ])
      const music = Array.from(ids, (id) => r.music.get(id)).filter(Boolean)
      c.send({ view, music })
    }
  }
  function detach(c: Client, explicit = false) {
    const r = c.room
    if (!r) return
    r.clients.delete(c)
    c.room = undefined
    if (explicit && ['LOBBY', 'READY'].includes(r.game.phase)) {
      rooms.delete(r.code)
      for (const peer of r.clients) {
        peer.room = undefined
        peer.send({ closed: 'The lobby closed. Create a new room.' })
      }
    } else publish(r)
  }
  function tick() {
    const now = clock()
    for (const [key, t] of seen) if (now - t.time > 900000) seen.delete(key)
    for (const [code, r] of rooms.entries()) {
      const g = expire(r.game, now)
      if (g !== r.game) {
        r.game = g
        r.active = now
        publish(r)
      }
      if (now - r.active >= 900000) {
        rooms.delete(code)
        for (const c of r.clients) {
          c.room = undefined
          c.send({ closed: 'Room expired' })
        }
      }
    }
  }
  function applyCommand(c: Client, b: Extract<Command, { event: 'move' | 'react' }>, now: number) {
    const token = c.token
    const r = c.room
    if (!r || !token || !r.tokens.includes(token)) throw Error('Rejoin the room')
    const g = expire(r.game, now)
    if (g !== r.game) {
      r.game = g
      publish(r)
    }
    const seat = activeSeat(r, c)
    if (b.event === 'react') {
      if (!['ROUND_RESULTS', 'MATCH_RESULTS'].includes(g.phase)) throw Error('React after reveal')
      for (const peer of r.clients) peer.send({ reaction: b.icon, seat })
    } else {
      if (b.match !== r.id + '-' + g.serial || b.seat !== seat || b.phase !== g.key)
        throw Error('Round changed. Try again.')
      const a = b.action
      if (a.type === 'hand') a.ids = shuffle(a.ids, randomInt)
      const newDeck = a.type === 'rematch' ? deck(g.settings, randomInt) : []
      const tracks =
        a.type === 'hand'
          ? a.ids.map((id) => {
              const t = catalog.lookup(id) ?? resolveTrack(id)
              if (!t) throw Error('Unknown or expired track. Search for it again.')
              return t
            })
          : []
      let next = move(g, seat, a, now, tracks, newDeck)
      for (const t of tracks) if (t.provider !== 'demo') r.music.set(t.id, t)
      if (next.serial !== g.serial) r.music.clear()
      if (r.pass && ['ready', 'next', 'rematch', 'heard'].includes(a.type))
        next = move(next, 1, a, now, catalog.tracks, newDeck)
      r.game = next
      r.active = now
      if (next.key !== g.key || ['READY', 'ROUND_RESULTS', 'MATCH_RESULTS'].includes(next.phase))
        publish(r)
      else for (const peer of r.clients) if (peer.token === token) publish(r, peer)
    }
  }
  function connect(send: Client['send']) {
    const c: Client = { send, count: 0, since: clock() }
    function receive(data: unknown) {
      const now = clock()
      if (now - c.since >= 10000) {
        c.count = 0
        c.since = now
      }
      if (++c.count > 60) return send({ error: 'Slow down and try again' })
      const parsed = envelope.safeParse(data)
      if (!parsed.success) return send({ error: 'Check your nickname or five-character code' })
      const { body: b, id, token } = parsed.data
      if (c.token && token !== c.token) return send({ error: 'Session changed. Refresh the page.' })
      c.token = token
      const receipt = token + id
      const prior = seen.get(receipt)
      const body = JSON.stringify(b)
      if (prior && prior.body !== body) return send({ error: 'Request ID already used' })
      if (prior) {
        if (c.room) publish(c.room, c)
        return send({ ack: id })
      }
      try {
        if (b.event === 'leave') {
          detach(c, true)
          send({ closed: '' })
          return send({ ack: id })
        }
        if (b.event === 'create') {
          detach(c)
          let code = makeCode()
          while (rooms.get(code)) code = makeCode()
          if (roomsSize() >= 200) throw Error('Room limit reached')
          const game = createGame(b.settings, deck(b.settings, randomInt))
          const r: Room = {
            code,
            id: randomBytes(12).toString('hex'),
            players: [b.player],
            tokens: [token],
            clients: new Set([c]),
            pass: !!b.partner,
            music: new Map(),
            game,
            active: now,
          }
          if (b.partner) {
            r.players.push(b.partner)
            r.game = join(game)
          }
          rooms.set(code, r)
          c.room = r
          publish(r)
        } else if (b.event === 'join' || b.event === 'resume') {
          const r = rooms.get(b.code)
          if (!r || (r.pass && !r.tokens.includes(token))) throw Error('Room not found or expired')
          if (!r.tokens.includes(token)) {
            if (b.event === 'resume') throw Error('This seat is unavailable')
            r.game = join(r.game)
            r.tokens.push(token)
            r.players.push(b.player)
            r.active = now
          }
          if (c.room !== r) detach(c)
          c.room = r
          r.clients.add(c)
          publish(r)
        } else {
          applyCommand(c, b, now)
        }
        seen.set(receipt, { time: now, body })
        send({ ack: id })
      } catch (e) {
        send({
          error: e instanceof Error ? e.message : 'Invalid action',
          id,
          ...(b.event === 'resume' ? { closed: 'Session expired. Join another room.' } : {}),
        })
      }
    }
    return { receive, close: () => detach(c) }
  }
  return { connect, tick }
}
