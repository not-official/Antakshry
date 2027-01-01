# Edge cases and acceptance checks

**Proposed playtest policy.** These outcomes require confirmation, especially technical points. See [state timing](GAME_STATE_MACHINE.md), [wire protocol](MULTIPLAYER_PROTOCOL.md) and [examples](MATCH_EXAMPLES.md).

## Cards and media

| Situation | Server ruling and visible recovery |
|---|---|
| Both submit the same recording in a single-card mode | Wait for both locks to avoid a search oracle. Show the shared track if permitted, mark a collision, consume the round 0–0 without a ballot. Different opaque card IDs do not make identical music distinguishable. |
| Repeat in another round | Reject a player's own earlier publicly revealed recording in this match, including collisions. Allow a track previously played only by the opponent. Do not count sealed timeout picks. Reset on rematch. Warn before locking and require sufficient mock catalog depth. |
| Duplicate within a trio | Reject the entire hand privately. Allow overlap across opposing trios. Compare canonical recording keys, falling back to provider plus track ID. Different releases can escape detection when metadata is incomplete. |
| Missing preview | A permitted playable alternative can qualify. Otherwise disable before lock, explain why and offer another song. Never assume an external link proves listening. Mock tests use original or authorized clips or a clearly labeled simulated listening step. |
| Media disappears after lock | A verified provider failure before voting voids the round 0–0. Suppress unavailable assets. A personal playback error permits retry within the deadline. Never let an unverified client report cancel a losing round. |
| Genre or prompt unavailable | Reject invalid settings before ready. A catalog outage that makes a live challenge impossible is a system failure. Consume that round 0–0 and flag it for review. |
| Discovery after play | Offer private saves and a chronological post-match mixtape of released cards, including bluff tracks labeled after resolution. Exclude unreleased hands and revoked content. Use permitted references only. No automatic export, downloads or public history. |

## Deadlines

- **Selection timeout** — one valid locked hand earns a proposed technical 2–0 against an incomplete hand. Reveal neither hand. An unsubmitted draft or partially filled trio is incomplete.
- **Listening timeout** — count a seat complete only after all required acknowledgements. A single complete seat takes the technical win. An acknowledgement is self-reported and can be rushed.
- **Voting or guess timeout** — one complete lock earns a technical 2–0. Publish no ballot, prediction, fake or guess. Missing answers never count as wrong guesses or deception.
- **Both incomplete** — 0–0. Every exception consumes one round. Apply a verified system failure before awarding technical points. If every round is void, the resulting 0–0 draw should be labeled as having no scored play.
- **Trade-off** — technical points prevent a trailing player from wiping out a likely loss by withholding a lock. They can punish poor connections and exceed what honest play would earn. Compare with an unranked abandoned-match policy before adoption. Repeated disconnects currently run through the scheduled timers.

## Room and transport

| Situation | Server ruling and visible recovery |
|---|---|
| Guest disconnects or loses network | Reserve the seat. Keep accepted locks. Continue server timers. Show reconnecting locally, disable new moves and resync on return. Never promote a spectator into the seat. |
| Browser refresh or second tab | Reauthenticate the same guest session and rebuild its private view. Local drafts may vanish. Both tabs share one seat and one lock. Missing credentials cannot reclaim a seat by nickname. |
| Host leaves | Before play, transfer controls to the remaining guest, reset readiness and reopen the seat. A dropped connection reserves it for a proposed 60 s before removal. During play, host has no special power. Continue as for disconnect. |
| Simultaneous submissions | Serialize by room. Accept both valid seats in either order. Same-seat competing locks accept the first valid one only. Preserve the same visible result for either arrival order given the same entropy. |
| Invalid or duplicate event | Validate membership, IDs, phase, mode and card ownership. Return a typed private error. Same request and content returns the prior receipt. Changed content with reused ID fails. Never apply points twice. |
| Delayed packet after phase change | Reject fresh stale input. A committed retry may return its receipt. Discard old views and sync current state. |
| Mobile backgrounding | Audio may pause. No automatic listening confirmation. On foreground resume, refresh the server clock and view before enabling actions. No timer reset. |
| Rejoin completed match | Original seats can retrieve final results until rematch or expiry. No new moves. An old match ID cannot address a new match. |
| Rematch | One request waits. Both requests create one new match. Reset all round data, score, prompts and repeat history. Reconfirm settings. Stale retries cannot create another match. |
| Server restart | In-memory rooms and receipts disappear. Show room unavailable and offer a new lobby. Do not reconstruct scores from client caches. |
