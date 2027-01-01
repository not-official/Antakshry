# Match state machine

The following is a **proposed** server implementation of [Game rules](GAME_RULES.md). The 60-second default for single-card selection is confirmed for Taste Duel and Genre Wars. Other durations, exception outcomes and shared defaults are playtest proposals.

## Room lifecycle

```mermaid
stateDiagram-v2
    [*] --> LOBBY
    LOBBY --> READY: two seats and valid settings
    READY --> LOBBY: edit settings or vacate seat
    READY --> ROUND_INTRO: both approve
    ROUND_INTRO --> SELECTING: intro ends
    SELECTING --> LOCKED: both hands committed
    LOCKED --> REVEALING: release both hands
    REVEALING --> LISTENING: flip window ends
    LISTENING --> VOTING: both finish
    VOTING --> ROUND_RESULTS: both responses committed
    SELECTING --> ROUND_RESULTS: timeout
    LOCKED --> ROUND_RESULTS: same recording
    SELECTING --> ROUND_RESULTS: confirmed outage
    LOCKED --> ROUND_RESULTS: media lost
    REVEALING --> ROUND_RESULTS: media lost
    LISTENING --> ROUND_RESULTS: timeout or unavailable media
    VOTING --> ROUND_RESULTS: timeout
    ROUND_RESULTS --> ROUND_INTRO: more rounds
    ROUND_RESULTS --> MATCH_RESULTS: last round
    MATCH_RESULTS --> READY: both request rematch
    MATCH_RESULTS --> [*]: room expires
```

Leaving an active match follows the disconnect policy and leaves the seat reserved. Administrative shutdown can discard the local room from any state. It never declares a winner.

## Transition table

Times start on server entry. Every member can request a private sync or leave in any state. Other gameplay actions are limited to this table. A ready player cannot alter a locked action.

| State | Entry and allowed actions | Exit |
|---|---|---|
| LOBBY | Creator seated. Host edits settings. Second guest may join. | Two seats and valid settings including available deck and media → READY. No game timer. |
| READY | Clear consents. Each seat can set or withdraw ready. Host edit or departure resets both via LOBBY. | Both ready for identical settings → freeze roster, zero totals, start round 1 in ROUND_INTRO. No game timer. |
| ROUND_INTRO | Draw and store the challenge once. Show round number and task. No submissions. | After 5 s → SELECTING. |
| SELECTING | Both draft privately. Each can lock one valid hand once. | Both locked → LOCKED. At 60 s by default or 150 s for triples → resolve missing input. |
| LOCKED | Internal barrier, no input or client wait. Check collision and freeze card IDs and order. | Immediately → REVEALING or unscored ROUND_RESULTS on single-song collision. |
| REVEALING | Both hands become public in one revision. Flip both together. Keep fake markers private. | After 2 s → LISTENING, regardless of animation completion. |
| LISTENING | Play manually. Each seat acknowledges each required card once heard. Require both singles or the opponent's trio. | Both complete → VOTING. At 90 s for singles or 120 s for triples → resolve missing input. Verified media failure → unscored ROUND_RESULTS. |
| VOTING | Lock exactly one complete ballot or one guess per seat. No partial locks. | Both locked → score once and enter ROUND_RESULTS. At 30 s → resolve missing input. |
| ROUND_RESULTS | Publish outcome and updated totals in one revision. React or save a permitted revealed track. | After 12 s → increment round and enter ROUND_INTRO, or MATCH_RESULTS after the last scheduled round. |
| MATCH_RESULTS | Freeze totals, outcome and available mixtape. React, save or request rematch. | Both opt in → new match ID in READY with same settings, cleared locks and fresh decks. Proposed 15 min expiry → close room. |

Create assigns a match ID before readiness. A one-seat lobby stays in LOBBY. A settings change with two seats re-enters READY after validation. Empty pregame rooms close. Proposed pregame inactivity limit is 15 minutes since last accepted join, settings or ready change. Expiry supersedes reconnect. Reactions and sync never extend expiry.

## Per-player lock within a shared phase

```mermaid
stateDiagram-v2
    [*] --> Editable
    Editable --> Editable: invalid submission
    Editable --> Committed: accepted before deadline
    Committed --> Committed: identical retry
    Committed --> Closed: peer commits or deadline
    Editable --> Closed: deadline
    Closed --> [*]
```

The first lock is private per-seat state within SELECTING or VOTING. Moving the whole room to LOCKED on the first submission would prevent the second. Only selection uses the shared LOCKED barrier. Results use a single transition when both responses arrive.

## Timing and resolution

- One server clock supplies timestamps and absolute deadlines. Sample time when processing the validated action in the serialized room queue. A new action requires time strictly before the deadline. At equality process expiry first. Lookup an authorized prior receipt before evaluating a retry as new.
- Timer callbacks carry match, round and phase IDs. Ignore stale callbacks. A delayed callback cannot extend the window. On resume, process overdue expiry before returning the current view. Give each newly entered phase its full window. No dependence on client clocks, animations or foreground tabs.
- A verified media outage from SELECTING through LISTENING overrides the normal exit and goes directly to unscored ROUND_RESULTS. For selection, listening and voting, completion means a valid hand, all required acknowledgements or a complete response respectively. Proposed technical result for one incomplete seat is 2–0 to the complete seat. Both incomplete or verified system failure gives 0–0. A collision also gives 0–0. All consume one scheduled round. These exceptions require approval. Never synthesize choices or expose incomplete ballots. See [edge cases](EDGE_CASES.md).
- Score and increment totals exactly once for the active match and round. Clear temporary private data on round change. Keep released history for results. A rejected action changes no score, timer or lock. Return a private error and allow correction until expiry. For stale phases send a fresh projection. See [protocol](MULTIPLAYER_PROTOCOL.md).
