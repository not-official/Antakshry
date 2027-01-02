# Decision log

## Confirmed direction

- **Product** — ANTAKSHRY, “Your song. My move.” Mobile-first installable multiplayer PWA with the four modes in [Game rules](GAME_RULES.md).
- **Boundaries** — Authoritative multiplayer server, independent game engine and interchangeable music providers.
- **Planned stack** — Next.js App Router, React, strict TypeScript, Tailwind CSS, Motion for React, Zustand, TanStack Query, Fastify, Socket.IO, Supabase, PostgreSQL, Drizzle ORM, Zod, Vitest, Playwright and pnpm workspaces. Versions remain open.

## Phase 2 · 2027-01-01

Confirmed by the gameplay brief. These entries supersede the earlier open questions where specified.

- D1 · Guest-first entry. Taste Duel and Genre Wars have two seats.
- D2–D3 · Taste Duel has 3/5/7 rounds, default 60 s selection, simultaneous reveal, listening, private preference and opponent prediction. Both lock before disclosure. One point per opponent preference and one per correct prediction. Highest total wins, ties draw. No incentive changes approved.
- D6 · Genre Wars inherits Taste Duel and supports fixed genres and roulette.
- D7 · Set the Scene uses a creative prompt each round, suitability votes and Taste Duel scoring.
- D8 · Two Truths & a Track requires three distinct songs per player, one private fake, randomized display, independent guessing, longer selection and one point each for identification and deception.
- D11 · Target $0 for local development and initial testing. Mock music only, no paid services or provisioning, no Redis for MVP. Commercial gameplay rights remain unverified.
- Product direction includes saved discoveries, post-match mixtapes, expressive unscored reactions and physical card throws and flips with accessible alternatives.

## Proposals awaiting validation

| ID | Proposal | Reason and trade-off |
|---|---|---|
| P1 | Start with Taste Duel and a fictional catalog. | Exercises private multiplayer choices early. Real provider restrictions still need separate validation. |
| P2 | Use one local game server and serialized in-memory rooms. | No external setup cost. Restart loses sessions. Supersedes the earlier database-first proposal. Measure before scaling. |
| P3 | Send complete player views after each visible change. | Easier privacy review and recovery at the cost of larger messages. |
| P4 | Cache the public shell and require connectivity for play. | Avoids stale moves and private offline storage. Limits offline use. |
| P5 | Use a record-sleeve visual language. | Makes cards recognizable. Verify readability and thumb reach on small phones. |

## Open decisions

| ID | Resolve before | Question |
|---|---|---|
| D1 | Room implementation | Approve two seats across all modes, invitations, guest recovery, host transfer and rematch expiry? |
| D2 | First rules tests | Approve 3/5/7 across modes, irreversible locks, same-song 0–0 and per-player repeat limits? Offer timer customization? |
| D3 | Competitive positioning | Keep baseline after playtests or evaluate a separate variant given the self-vote incentive? |
| D4 | Recovery tests | Approve [timers](GAME_STATE_MACHINE.md), technical 2–0, double timeout 0–0, no pause and local restart loss? |
| D5 | Live catalog | Which provider permits this gameplay, attribution, territories, playback, storage and mixtape links? What evidence identifies recordings and listening? |
| D6 | Genre Wars | Approve shared roulette, curated alias list and track-level any-tag validation? |
| D7 | Set the Scene | Approve editorial categories, balanced draws, concept exclusions and prompt moderation ownership? |
| D8 | Two Truths & a Track | Approve 150 s selection, shared match lengths, overlap across trios and simultaneous reveals? |
| D9 | Persisting player data | Which saves survive a session? Decide consent, retention, deletion, reporting, audience, explicit content and reaction timing. |
| D10 | PWA validation | Which browsers, devices, languages, installation flows and offline experiences are supported? |
| D11 | Deployment | Where will long-lived sockets run? What concurrency, latency, bundle and recovery targets determine readiness? |
| D12 | Workspace setup | Which runtime, pnpm and framework versions will be pinned? What CI environment runs the checks? |

When a choice is approved, record its ID, date, decision, reason, alternatives and consequences. Update affected rules, tests and roadmap gates. Keep superseded decisions traceable.

## Phase 3 · reversible local prototype defaults

These implementation choices take precedence over earlier proposals for the local build only. Confirmed scoring is unchanged, including the documented incentive to vote for yourself.

- **D1** — Two guests, one seat per browser profile, five-character invitations and an explicit host start after both ready. Pass & Play shares one clock and listening step with private selection and ballot handoffs. Closing a lobby explicitly closes it for both. Transient disconnects preserve seats. Active rounds keep running. Two rematch consents reset the match. Reconfirm readiness.
- **D2–D4** — All modes offer 3/5/7 rounds. Choose 30/60/90 seconds for singles or 90/150/180 for triples. Intro lasts 3 seconds, reveal 1.4, listening 90 or 120, response 40, results 15 or until both continue. No pause. One completed seat on timeout earns 2–0. Neither completed or identical single picks gives 0–0. No repeating your own released tracks. Inactive rooms expire after 15 minutes. The client gates listening on starting each sample, with a playback-error escape. This is self-reported.
- **D5–D8** — Forty fictional recordings and browser-generated instrumental loops. One curated tag per recording. Shared fixed genre or roulette, ten original/editorial prompt entries with non-repeating category rotation and concept exclusion, independently shuffled triples with overlap allowed. No commercial provider approval.
- **D9** — Saves, guest identity, preferences and the most recent 40 matches persist in this browser's local storage. Results include released answers. Clear site data to remove them. Reactions only at results. No remote accounts, analytics or uploads.
- **D10–D12** — Midnight, lime and violet supersede the earlier blue and paper palette. A static Next.js export and one local Node process serve mobile and desktop. No paid infrastructure. The full transport targets Fastify and Socket.IO. The offline installation uses Node HTTP and ws. No cross-process room recovery. See [local validation](../DEVELOPMENT.md).

## Phase 4 local defaults

- **D5** — Use MusicBrainz by default and offer Wikidata as a manual alternative. Metadata cards support external listening with self-confirmation while the clock runs. They never substitute another recording. Only synthetic demos and eligible [Commons uploads](MUSIC_PROVIDERS.md) play inside the app. No synchronized audio. Use original generated artwork. Hide explicitly marked titles and albums by default. Unrated material can appear.
- **D6** — Keep Genre Wars on curated demos until eligible genre evidence is available. Treat different provider IDs as different submissions, even if two versions sound alike. Cross-provider recording reconciliation is deferred.
- **D9** — Keep the five most recent search terms that led to a selection on this browser. Suppress this history during shared-device play. Preserve credit and stable provider references for favorites and recent matches. Do not store media or temporary streams. Revisit rights and infrastructure before public release.
