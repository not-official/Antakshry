# Architecture

## Phase 3 runtime

The implementation uses apps/web (Next.js static export), apps/server (one Node process), packages/game-engine, packages/shared, packages/music-provider and packages/database (in-memory store interface only). The pure engine's move, expire and project functions own legal transitions, scores and disclosure. The server processes each command synchronously, injects random arrangements and time, and pushes a fresh authorized view. The local music adapter supplies 40 records. Web Audio synthesizes tracks on demand.

The installed offline build runs the same room controller via Node HTTP and ws. A full dependency installation selects Fastify and Socket.IO. Only the offline transport was verified here. The web client uses React state for the local catalog and UI. See [Development](../DEVELOPMENT.md) for setup and the [decision log](DECISIONS.md) for implemented defaults. The following design retains the original names and future persistence plans for reference.

## Original proposal

Use a pnpm workspace with two applications and three shared packages. Start with one authoritative server deployment. Keep the engine executable in a Vitest process with no network, clock, framework or database.

| Proposed location | Owns |
|---|---|
| `apps/web` | Next.js App Router, React, Tailwind CSS, Motion for React, installable PWA and player interactions. |
| `apps/server` | Fastify HTTP endpoints, Socket.IO sessions, authorization, serialized room updates, receipt storage and provider access. |
| `packages/game` | Pure rule transitions, mode-specific validation, resolution and player-specific views. |
| `packages/contracts` | Zod schemas and inferred TypeScript types for public commands, receipts, errors and player views. |
| `packages/music` | Server-side provider interface, capability checks, adapters and synthetic catalog. |

These are proposed paths. No workspace exists yet. Keep persistence in the server until another consumer needs it.

## Dependency direction

Web and server share wire contracts. Only the server imports the engine and music adapters at runtime. The server translates validated messages into engine inputs and checks outgoing views against the public schemas. The engine owns its types and consumes normalized track facts. No provider SDK or secret state crosses into the browser bundle.

## Engine design · proposed

The engine interface is the test surface. Given a match, an authenticated seat action or server timeout, explicit time and supplied random draws, return the next immutable match or a typed rejection. A separate projection function produces only what a given seat can see. Run the same projection for pushes and reconnects. Keep internal match types inaccessible to the web package.

| Module inside packages/game | Decisions kept together |
|---|---|
| Match | Phase transitions, deadline comparisons, locked seats, exception resolution, cumulative scores and outcome. Use discriminated unions for phase data and exhaustive checks. |
| Taste Duel | Single unrestricted hand, two-card ballot and prediction. |
| Genre Wars | Fixed or roulette challenge and normalized eligibility. Reuse single-card mechanics. |
| Set the Scene | Prompt draw and concept history. Reuse the ballot with a suitability question. |
| Two Truths & a Track | Distinct triple, marker validation, concealed shuffle, guess ownership and deception points. |
| Scoring | Pure preference and prediction calculation shared by three modes. Keep bluff scoring distinct. Aggregate completed results once, independently of mode. |
| Player view | Explicit release rules for cards, ballots, guesses and history. Project from allowed fields instead of filtering a serialized match. |

Keep mode functions together by rule. Start with an exhaustive switch on the mode and ordinary function calls. A base class, plugin registry or generic workflow interpreter would scatter the four sets of invariants. Keep a helper only when deleting it would duplicate a meaningful decision. The server supplies entropy in canonical seat order, stores resolved draws and wakes deadlines. No direct randomness, wall clock, database, React, provider SDK or Socket.IO inside the engine.

## One move from tap to receipt

1. React shows a pending card and sends a command carrying a unique request ID, room, round, phase identifier and the player's choice. The server derives the actor from the verified session.
2. Fastify or Socket.IO validates shape and size, checks membership and limits abuse. Resolve any required provider facts outside the room transaction. Recheck authorization and phase when applying the move.
3. One local process owns a map of rooms. Queue commands per room. Recheck membership and use the [protocol](MULTIPLAYER_PROTOCOL.md) receipt rules before checking the phase. A simultaneous move survives an unrelated seat update.
4. Apply the pure transition. Replace the room state, its internal version and receipts together before any asynchronous delivery. A failed validation cannot partially lock a hand. Serialize deadline events in the same queue.
5. Project both seats. Send a full view only to a seat whose visible state changed. Exclude clock drift from change detection. Maintain separate view revisions. Keep privileged state out of public caches and telemetry.

## Storage and cost

Development and initial testing target **$0**. Run web and server locally with the mock provider and in-memory rooms. No Redis, paid API, subscription, cloud provisioning or database prerequisite. A restart loses rooms and receipts. A local guest credential binds the seat independently of a socket. Check origin, membership and request limits on every relevant transport.

Defer Drizzle and Supabase PostgreSQL until persistence has a demonstrated need. First test with isolated local PostgreSQL. A durable adapter would atomically persist room state, receipts and deadlines before delivery, then restore overdue rooms on restart. Keep credentialed writes server-side. Review least privilege, row policies and retention before exposing any stored player data. Do not introduce distributed coordination until multiple writers are actually required.

## Music boundary

Use a small provider interface with search and lookup by provider plus track ID. Return only permitted display fields and capabilities, such as attribution, outbound link, artwork or preview availability. Use a server-issued card reference for gameplay. Keep provider IDs scoped to their catalog. Cross-provider equivalence is unresolved.

A provider may lack genres, previews or artwork. Expose those limits explicitly. Never derive eligibility from a client-supplied tag. Handle throttling, withdrawn tracks and temporary failures without silently changing a committed card. Decide the round policy before live integration.

For each provider, document the terms source, review date, applicable territories, multiplayer use, attribution, linking, playback, caching, retention and deletion obligations. Verify permission before enabling each capability. Apply the same restrictions to database snapshots, logs and service workers. Default to synthetic data where permission is unclear.

Use a mock adapter with stable recording keys, multi-genre fixtures, unavailable media and synthetic or explicitly authorized clips. Keep the first adapter simple. Add a second only after approval. The engine receives normalized identity, eligibility facts and playability. The server resolves display rights again for saves and mixtapes. Reactions bypass scoring. Keep discovery data separate from authoritative match state.

## Verification

Replay [worked examples](MATCH_EXAMPLES.md) with fixed entropy and time. Enumerate all 16 binary ballot combinations and four bluff correctness pairs. Check score bounds, seat symmetry, arrival order, deadline equality and idempotent resolution. Inspect serialized views of both seats before and after every release. Exercise the [state machine](GAME_STATE_MACHINE.md) through public operations, then test adapters separately.

## Web and PWA

- Use Server Components for static content and narrow client components for the live table. Load independent data concurrently and defer optional playback code.
- TanStack Query owns HTTP search and lookup state. Zustand holds ephemeral UI choices and the latest server view. Maintain one live subscription per room and clear player-specific state on identity change.
- Plan a manifest, icons, HTTPS, service worker and standalone layout. Cache versioned public assets only by default. Keep private responses and provider content out of offline storage.
- Show connection loss and pause live actions until resynchronized. Avoid activating a disruptive update mid-round. Test launch, refresh, update and reconnect on target devices.

See [Rules](GAME_RULES.md), [Decisions](DECISIONS.md) and [Roadmap](ROADMAP.md) for unresolved policies and verification.

## Phase 4 local music path

This describes the running export and supersedes planned client data libraries for this slice. See [provider evidence](MUSIC_PROVIDERS.md).

1. Discovery debounces input for 320 ms. Fetch cancellation discards stale pages. Only the local HTTP server contacts catalog APIs. Search terms reach the chosen provider, never the opponent through game events. The process reuses up to 128 result pages for five minutes and spaces upstream metadata calls by 1.1 seconds per service family. Overloaded queues return a retryable error.
2. Provider adapters validate and normalize records. The server maps provider plus stable ID to a numeric key compatible with the existing engine. The bounded registry holds up to 8,000 entries and rejects known key collisions. Revalidate library references on reuse. Expired entries may require a new search.
3. Rooms retain accepted records. Each seat receives metadata only for cards visible to it. The engine continues to handle numeric picks, ordering, timing and scoring without network calls. A reconnect uses the same seat projection.
4. A shared browser deck handles local synthesis and one user-initiated media source. The server resolves a Commons page ID again at playback and checks license evidence, URL, format and size before streaming. No media URL enters local storage. External listening uses an ordinary search link.
5. Saved items and up to 40 match histories reference a local facts table. Derive provenance from retained rounds. Legacy demo IDs resolve without migration. No cross-device sync.
