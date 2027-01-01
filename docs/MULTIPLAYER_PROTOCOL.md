# Multiplayer protocol

## Phase 3 implementation

The runtime contract is [packages/shared/index.ts](../packages/shared/index.ts). A client sends a command envelope containing a guest seat token, unique request ID and discriminated body. The server binds the token to the connection on first use. Never share the token in invitations. The Socket.IO adapter uses command and state events. The offline ws adapter uses JSON at /live on the same port.

Create, join, resume and leave control room membership. A move includes the match ID, seat, phase key and a ready, start, hand, heard, vote, next or rematch action. React is a separate results-only command. The server replies with ack, error, closed, reaction or view packets. Each seat sees its own scoped snapshot. Private locks publish only to the actor until the shared transition. Resume fetches current state on reconnect or foreground. Same-ID retries within 15 minutes cannot repeat a move. Timers remain authoritative.

The original proposal below specifies more granular events, revision numbers, credentials and error types for later work. The local prototype relies on ordered delivery per connection and fresh snapshots on reconnection. It does not implement a durable pending command queue.

## Socket.IO match protocol · original proposal

One authenticated guest connection represents a session. A server-assigned seat survives socket replacement. A room is the two-player meeting place. Each match has its own identity, including before the first round. See [state machine](GAME_STATE_MACHINE.md) and [exception policies](EDGE_CASES.md).

## Client → server

Each event has a private callback. No general state patch, score, clock override or client-triggered reveal exists. A trusted local test catalog supplies opaque track references. Search remains separate from the match socket.

| Event | Body | Preconditions and effect |
|---|---|---|
| room:create | Create | Host gets a room, invitation and initial view. |
| room:join | Join | Redeem invitation for a free lobby seat. |
| room:sync | Sync | Reauthorize, fetch complete current view and permitted pending receipts. |
| room:settings | Move & SettingsChange | Host in LOBBY or READY. Reset consent. |
| room:ready | Move & Ready | READY. Submit explicit consent value. |
| hand:lock | Move & Hand | SELECTING. Validate catalog, constraints and fake privately. |
| listen:heard | Move & Heard | LISTENING. Confirm one required card. Repeated card has no extra effect. |
| response:lock | Move & ResponseLock | VOTING. One complete mode-appropriate response. |
| match:rematch | Move | MATCH_RESULTS. Record one consent per seat. |
| room:leave | Move | Release pregame seat or disconnect from an active seat. |
| social:react | Move & Reaction | Results only. Rate-limit and relay an allowed symbol. No score or timer changes. |

Private saves can remain local during testing. Never broadcast which cards a guest saved.

## Proposed TypeScript wire shapes

Illustrative declarations for future strict TypeScript and Zod contracts. Enforce exact keys, string limits, finite integers, tuple sizes and cross-field rules at runtime. Times are server Unix milliseconds.

```ts
type Seat = 'A' | 'B'
type Pair<T> = { A: T, B: T }
type Id = string
type Phase = 'LOBBY' | 'READY' | 'ROUND_INTRO' | 'SELECTING' | 'LOCKED'
  | 'REVEALING' | 'LISTENING' | 'VOTING' | 'ROUND_RESULTS' | 'MATCH_RESULTS'
type Mode = { kind: 'taste' | 'scene' | 'truths' }
  | { kind: 'genre', draw: 'fixed', genre: string }
  | { kind: 'genre', draw: 'roulette', pool: string[] }
interface Settings { mode: Mode, rounds: 3 | 5 | 7 }
interface RequestId { requestId: Id }
interface Create extends RequestId { settings: Settings }
interface Join extends RequestId { invite: string }
interface Sync { roomId: Id, matchId: Id, pending: Id[] }
interface Move extends RequestId {
  roomId: Id, matchId: Id, round: number, phaseId: Id
}
interface SettingsChange { settings: Settings }
interface Ready { ready: boolean }
type Hand = { kind: 'single', track: Id }
  | { kind: 'trio', tracks: [Id, Id, Id], fake: Id }
interface Heard { cardId: Id }
type ResponseLock = { kind: 'ballot', vote: Id, prediction: Id }
  | { kind: 'guess', cardId: Id }
interface Reaction { symbol: 'heart' | 'clap' | 'spark' }
interface Card { id: Id, owner: Seat, title: string, artist: string }
type Outcome =
  | { kind: 'ballots', answers: Pair<Extract<ResponseLock, {kind: 'ballot'}>> }
  | { kind: 'guesses', guesses: Pair<Id>, fakes: Pair<Id> }
  | { kind: 'timeout', step: 'selection' | 'listening' | 'response',
      complete: Seat | null }
  | { kind: 'collision' | 'mediaFailure' }
interface Result {
  round: number, cards: Card[], outcome: Outcome, earned: Pair<number>
}
interface View {
  roomId: Id, matchId: Id, revision: number, phase: Phase, phaseId: Id,
  serverNow: number, deadline: number | null, round: number, settings: Settings,
  host: Seat, seats: Seat[], ready: Seat[], rematch: Seat[],
  challenge: string | null, cards: Card[], totals: Pair<number>,
  history: Result[], winner?: Seat | 'draw',
  me: { seat: Seat, hand?: Hand, heard: Id[], response?: ResponseLock }
}
type Failure = 'INVALID' | 'UNAUTHORIZED' | 'ROOM_UNAVAILABLE' | 'STALE'
  | 'LOCKED' | 'EXPIRED' | 'INELIGIBLE' | 'ID_REUSED' | 'RATE_LIMIT' | 'RETRY'
type Receipt = { requestId: Id, ok: true, matchId: Id, revision: number }
  | { requestId: Id, ok: false, code: Failure }
interface Joined { receipt: Extract<Receipt, {ok: true}>, view: View, invite?: string }
interface Synced { view: View, receipts: Receipt[] }
interface Reacted extends Reaction { matchId: Id, round: number, seat: Seat }
```

Create and join return Joined on success, sync returns Synced. These three can instead return a failure with a code and optional request ID. Other callbacks return Receipt. A success acknowledges commit. It never authorizes a phase change on its own. Round zero is pregame. The server selects timer defaults. Track references are catalog IDs, ballot and guess IDs are revealed cards in this round.

## Server → client

| Event | Payload | Handling |
|---|---|---|
| room:view | View | Replace with the complete projection for this seat. Contains phase, locks visible to self, released history and totals. |
| social:reacted | Reacted | Ephemeral animation for the matching round. No replay or score. |
| room:closed | { roomId, reason } | Expired, removed or unavailable. Clear private state and offer lobby. |
| room:error | { code, requestId? } | Private connection or protocol failure outside a callback. Never echo raw payloads. |

## Visibility and ordering

- Before release, public cards are empty. Each guest can recover only their own hand, heard cards and locked response. Do not publish the other seat's progress, search, fake, vote, prediction or guess. No interim totals for the current round.
- REVEALING releases both hands as one state change. Delivery times may differ. Never send hidden fields ahead of a synchronized animation. Server-generated opaque card IDs and shuffled positions must not encode source order or fakes. Supply permitted playback metadata through authorized lookup.
- ROUND_RESULTS publishes completed answers, card identities and earned points together. Timeout records have no hidden choices. Collision results can release the shared song. Winner appears only at MATCH_RESULTS. Remove temporary private fields after resolution.
- Emit only to the intended seat after a visible change. Use a strictly increasing **per-seat view revision** within a match, distinct from the internal room write counter. Never signal private progress with a room-wide counter. An unchanged sync can refresh server time without changing revision.
- Accept a complete newer view even across gaps. Ignore older views. On a push with an unfamiliar match ID, request an explicit authorized sync to establish the new match before accepting pushes for it. For an old match ID, sync may return the current match to an authorized seat without old receipts. Never switch matches on an unsolicited delayed packet.

## Delivery, retry and recovery

1. Verify guest session, invitation or membership, validate payload and apply limits. Serialize room writes. Bind retries to actor, room, match and request ID. For create and join use the guest session and request ID before membership exists.
2. Compare event name and canonical body against any receipt before phase checks. Same request returns its original outcome without another effect. Changed content returns ID_REUSED. Rebuild any attached view from current permissions. For rematch acceptance the callback identifies the completed match. Return the new view through sync. Keep accepted receipts for the room lifetime, including rematch transitions. Terminal game rejections can be retained too. Discard all on expiry. Bound traffic and pending list sizes.
3. For a new command check match, round, phase ID, deadline and legal action. A phase ID changes on each entry and settings reset. Do not require an exact room revision. Check ballot targets against either current card and guesses against the opponent's trio. Reject a second lock with a different ID.
4. Commit state and receipt before callbacks or pushes. A response can arrive before its callback. On lost acknowledgement, stop showing certainty, sync pending IDs and retry identical content only if still applicable. Missing receipt alone proves nothing. Never replay stale input into a new phase.
5. On reconnect, foreground, revision uncertainty or periodic health check, authenticate again and request room:sync. Rebuild controls from the view. If the process restarted and the room is gone, report unavailable. Never trust local scores.
6. INVALID or INELIGIBLE permits correction with a fresh ID while open. STALE, LOCKED or EXPIRED requires sync. Back off on RATE_LIMIT or transient RETRY. Reauthenticate on UNAUTHORIZED. Use generic errors for inaccessible rooms. Validate origins, keep credentials out of URLs and redact private data from logs.
