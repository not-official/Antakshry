# Decision log

## Confirmed direction

- **Product** — ANTAKSHRY, “Your song. My move.” Mobile-first installable multiplayer PWA with the four modes in [Game rules](GAME_RULES.md).
- **Boundaries** — Authoritative multiplayer server, independent game engine and interchangeable music providers.
- **Planned stack** — Next.js App Router, React, strict TypeScript, Tailwind CSS, Motion for React, Zustand, TanStack Query, Fastify, Socket.IO, Supabase, PostgreSQL, Drizzle ORM, Zod, Vitest, Playwright and pnpm workspaces. Versions remain open.

## Proposals awaiting validation

| ID | Proposal | Reason and trade-off |
|---|---|---|
| P1 | Start with Taste Duel and a fictional catalog. | Exercises private multiplayer choices early. Real provider restrictions still need separate validation. |
| P2 | Use one game server and transactional room updates. | Simplifies ordering and retries. A busy room can contend on one row. Measure before scaling. |
| P3 | Send complete player views after each change. | Easier privacy review and recovery at the cost of larger messages. |
| P4 | Cache the public shell and require connectivity for play. | Avoids stale moves and private offline storage. Limits offline use. |
| P5 | Use a record-sleeve visual language. | Makes cards recognizable. Verify readability and thumb reach on small phones. |

## Open decisions

| ID | Resolve before | Question |
|---|---|---|
| D1 | Room implementation | Guest or account identity? How do invitations, room access, host departure and rejoining work? What player counts are supported? |
| D2 | First rules tests | How many submissions and rounds? Are duplicates, edits, abstentions and self-votes allowed? When does input close? |
| D3 | Taste Duel resolution | Who predicts whom and when? What earns points? How are ties, winners, anonymity and small-room inference handled? |
| D4 | Recovery tests | What happens on timeout, disconnect, late join, abandonment or server restart? Which deadlines pause? |
| D5 | Live catalog | Which providers and territories permit this use? What may be displayed, stored, played or linked? How are duplicates and unavailable tracks handled? |
| D6 | Genre Wars | Who selects genres? How are random assignments distributed? Which genre evidence counts? What judging rules apply? |
| D7 | Set the Scene | Who supplies and moderates prompts? How is a winner chosen? |
| D8 | Two Truths & a Track | Are triples simultaneous or sequential? Can tracks repeat? How are guesses, reveals and scoring handled? |
| D9 | Persisting real player data | What is retained, for how long and for what purpose? How are deletion, abuse reports, explicit content and audience restrictions handled? |
| D10 | PWA validation | Which browsers, devices, languages, installation flows and offline experiences are supported? |
| D11 | Deployment | Where will long-lived sockets run? What concurrency, latency, bundle and recovery targets determine readiness? |
| D12 | Workspace setup | Which runtime, pnpm and framework versions will be pinned? What CI environment runs the checks? |

When a choice is approved, record its ID, date, decision, reason, alternatives and consequences. Update affected rules, tests and roadmap gates. Keep superseded decisions traceable.
