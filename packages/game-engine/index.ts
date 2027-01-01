import type { Action, Seat, Settings } from '../shared/index.ts'
type Phase =
  | 'LOBBY'
  | 'READY'
  | 'ROUND_INTRO'
  | 'SELECTING'
  | 'LOCKED'
  | 'REVEALING'
  | 'LISTENING'
  | 'VOTING'
  | 'ROUND_RESULTS'
  | 'MATCH_RESULTS'
type Hand = Extract<Action, { type: 'hand' }>
type Vote = Extract<Action, { type: 'vote' }>
type Pair<T> = [T, T]
export type Points = Pair<number>
export type Result = {
  points: Points
  cards: number[][]
  reason: string
  votes: Vote[]
  fakes: number[]
  challenge: string
}
export interface Game {
  settings: Settings
  phase: Phase
  key: number
  deadline: number
  round: number
  scores: Points
  history: Result[]
  done: Pair<boolean>
  hands: Pair<Hand | null>
  votes: Pair<Vote | null>
  challenge: string
  deck: string[]
  serial: number
}
type Song = { id: number; genre: string }
export const seats = [0, 1] as const
export const other = (i: Seat): Seat => (i === 0 ? 1 : 0)
export function createGame(settings: Settings, deck: string[]): Game {
  return {
    settings,
    phase: 'LOBBY',
    key: 0,
    deadline: 0,
    round: 0,
    scores: [0, 0],
    history: [],
    done: [false, false],
    hands: [null, null],
    votes: [null, null],
    challenge: '',
    deck,
    serial: 1,
  }
}
function enter(g: Game, phase: Phase, now: number, duration = 0) {
  g.key++
  g.phase = phase
  g.deadline = duration ? now + duration * 1000 : 0
  g.done = [false, false]
}
export function join(game: Game) {
  if (game.phase !== 'LOBBY') throw Error('Room is full')
  const g = structuredClone(game)
  enter(g, 'READY', 0)
  return g
}
function intro(g: Game, now: number) {
  g.round++
  g.hands = [null, null]
  g.votes = [null, null]
  g.challenge = g.deck[g.round - 1] || ''
  enter(g, 'ROUND_INTRO', now, 3)
}
export function preferenceScore(cards: Points, votes: Pair<Vote>): Points {
  const score = (s: Seat) =>
    Number(votes[other(s)].pick === cards[s]) + Number(votes[s].predict === votes[other(s)].pick)
  return [score(0), score(1)]
}
export function bluffScore(correct: Pair<boolean>): Points {
  const a = Number(correct[0]) + Number(!correct[1])
  return [a, 2 - a]
}
function finish(g: Game, now: number, reason: string, points: Points) {
  const complete = reason === 'Played'
  const cards = g.phase === 'SELECTING' ? [] : g.hands.map((h) => h!.ids)
  g.history.push({
    cards,
    reason,
    points,
    challenge: g.challenge,
    votes: complete ? (g.votes as Pair<Vote>) : [],
    fakes: complete ? g.hands.flatMap((h) => (h?.fake === undefined ? [] : [h.fake])) : [],
  })
  for (const s of seats) g.scores[s] += points[s]
  enter(g, 'ROUND_RESULTS', now, 15)
}
function advance(g: Game, now: number) {
  if (g.round === g.settings.rounds) enter(g, 'MATCH_RESULTS', now)
  else intro(g, now)
}
export function expire(game: Game, now: number): Game {
  if (!game.deadline || game.deadline > now) return game
  const g = structuredClone(game)
  switch (g.phase) {
    case 'ROUND_INTRO':
      enter(g, 'SELECTING', now, g.settings.seconds)
      break
    case 'REVEALING':
      enter(g, 'LISTENING', now, g.settings.mode === 'Two Truths & a Track' ? 120 : 90)
      break
    case 'ROUND_RESULTS':
      advance(g, now)
      break
    case 'SELECTING':
    case 'LISTENING':
    case 'VOTING':
      finish(g, now, 'Time expired', g.done[0] ? [2, 0] : g.done[1] ? [0, 2] : [0, 0])
      break
  }
  return g
}
function validateHand(g: Game, s: Seat, a: Hand, songs: Song[], trio: boolean) {
  if (a.ids.length !== (trio ? 3 : 1) || new Set(a.ids).size !== a.ids.length)
    throw Error('Choose distinct songs')
  if (trio ? a.fake === undefined || !a.ids.includes(a.fake) : a.fake !== undefined)
    throw Error('Check the fake')
  for (const id of a.ids) {
    const song = songs.find((t) => t.id === id)
    if (!song || (g.settings.mode === 'Genre Wars' && song.genre !== g.challenge))
      throw Error('Track unavailable for this challenge')
    if (g.history.some((r) => r.cards[s]?.includes(id))) throw Error('Already played this track')
  }
}
function lockHand(g: Game, s: Seat, a: Hand, now: number) {
  g.hands[s] = a
  g.done[s] = true
  if (!g.done.every(Boolean)) return
  enter(g, 'LOCKED', now)
  if (a.ids.length === 1 && g.hands[other(s)]!.ids[0] === a.ids[0])
    finish(g, now, 'Same song', [0, 0])
  else enter(g, 'REVEALING', now, 1.4)
}
function ballot(g: Game, s: Seat, a: Vote, now: number, trio: boolean) {
  const hands = g.hands as Pair<Hand>
  const cards: Points = [hands[0].ids[0], hands[1].ids[0]]
  if (
    trio
      ? !hands[other(s)].ids.includes(a.pick) || a.predict !== undefined
      : !cards.includes(a.pick) || a.predict === undefined || !cards.includes(a.predict)
  )
    throw Error('Invalid ballot')
  g.votes[s] = a
  g.done[s] = true
  if (!g.done.every(Boolean)) return
  const votes = g.votes as Pair<Vote>
  const points = trio
    ? bluffScore([votes[0].pick === hands[1].fake, votes[1].pick === hands[0].fake])
    : preferenceScore(cards, votes)
  finish(g, now, 'Played', points)
}
export function move(
  game: Game,
  s: Seat,
  a: Action,
  now: number,
  songs: Song[],
  rematchDeck: string[] = [],
): Game {
  if (game.deadline && now >= game.deadline) throw Error('Time expired')
  const g = structuredClone(game)
  if (a.type === 'start' && g.phase === 'READY' && s === 0 && g.done.every(Boolean)) {
    intro(g, now)
    return g
  }
  if (g.done[s]) throw Error('Already locked')
  const trio = g.settings.mode === 'Two Truths & a Track'
  if (a.type === 'ready' && g.phase === 'READY') g.done[s] = true
  else if (a.type === 'hand' && g.phase === 'SELECTING') {
    validateHand(g, s, a, songs, trio)
    lockHand(g, s, a, now)
  } else if (a.type === 'heard' && g.phase === 'LISTENING') {
    g.done[s] = true
    if (g.done.every(Boolean)) enter(g, 'VOTING', now, 40)
  } else if (a.type === 'vote' && g.phase === 'VOTING') ballot(g, s, a, now, trio)
  else if (a.type === 'next' && g.phase === 'ROUND_RESULTS') {
    g.done[s] = true
    if (g.done.every(Boolean)) advance(g, now)
  } else if (a.type === 'rematch' && g.phase === 'MATCH_RESULTS') {
    g.done[s] = true
    if (g.done.every(Boolean)) {
      const fresh = join(createGame(g.settings, rematchDeck))
      return { ...fresh, key: g.key + 1, serial: g.serial + 1 }
    }
  } else throw Error('That action is unavailable now')
  return g
}
export function project(g: Game, s: Seat) {
  const { phase, settings, key, round, scores, history, challenge, deadline, serial } = g
  const publicReady = phase === 'READY' || phase === 'MATCH_RESULTS' || phase === 'ROUND_RESULTS'
  const cards = ['REVEALING', 'LISTENING', 'VOTING'].includes(phase)
    ? g.hands.map((h) => h!.ids)
    : []
  return {
    phase,
    settings,
    key,
    round,
    scores,
    history,
    challenge,
    deadline,
    serial,
    cards,
    seat: s,
    done: g.done[s],
    ready: publicReady ? g.done : [],
    mine: phase === 'SELECTING' ? g.hands[s]?.ids : undefined,
  }
}
export type View = ReturnType<typeof project> & {
  code: string
  players: { name: string; avatar: number }[]
  online: boolean[]
  pass: boolean
  now: number
  match: string
}
