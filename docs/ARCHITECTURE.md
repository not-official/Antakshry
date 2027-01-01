# Proposed architecture

Use a pnpm workspace with two applications and three shared packages. Start with one authoritative server deployment. Keep the engine executable in a Vitest process with no network, clock, framework or database.

| Proposed location | Owns |
|---|---|
| `apps/web` | Next.js App Router, React, Tailwind CSS, Motion for React, installable PWA and player interactions. |
| `apps/server` | Fastify HTTP endpoints, Socket.IO sessions, authorization, room coordination, persistence and provider access. |
| `packages/game` | Pure rule transitions, mode-specific validation, resolution and player-specific views. |
| `packages/contracts` | Zod schemas and inferred TypeScript types for public commands, receipts, errors and player views. |
| `packages/music` | Server-side provider interface, capability checks, adapters and synthetic catalog. |

These are proposed paths. No workspace exists yet. Keep persistence in the server until another consumer needs it.

## Dependency direction

Web and server share wire contracts. Only the server imports the engine and music adapters at runtime. The server translates validated messages into engine inputs and checks outgoing views against the public schemas. The engine owns its types and consumes normalized track facts. No provider SDK or secret state crosses into the browser bundle.

## One move from tap to receipt

1. React shows a pending card and sends a command carrying a unique request ID, room, round, phase identifier and the player's choice. The server derives the actor from the verified session.
2. Fastify or Socket.IO validates shape and size, checks membership and limits abuse. Resolve any required provider facts outside the room transaction. Recheck authorization and phase when applying the move.
3. Serialize updates per room. A proposed PostgreSQL transaction locks the room row, checks for a previous receipt scoped to room, actor and request ID, and reads current state. A matching retry returns its authorized receipt. Reject ID reuse with different input.
4. The engine checks eligibility and returns a new state or a domain error. Pass time and any random choices explicitly. Keep mode rules in small functions. Treat timeouts as server commands subject to the same phase checks.
5. Commit state, monotonic revision and receipt together. Emit only after commit. A simultaneous valid vote by another player should survive an unrelated revision change in the same phase.
6. Send each recipient a fresh allowed view. Start with complete views to simplify recovery. On reconnect or missed updates, reauthorize and fetch the latest view. Ignore older revisions. Reconcile pending commands by request ID.

A crash between commit and delivery can leave a connected client behind. Reconcile on resume and periodic revision checks. Recover active rooms and overdue deadlines from durable state on restart if that recovery policy is adopted. Multi-instance delivery and failover need a separate design before horizontal scaling.

## Storage and trust

Use Supabase-hosted PostgreSQL with Drizzle ORM and reviewed migrations. Proposed records cover rooms, membership, current match state and command receipts. Keep private game data inaccessible to browser roles. Use least-privilege database access and test row-level security for any client-exposed tables. Do not grant direct game writes to the web client.

Verify session credentials on connection, enforce origin policy and recheck membership on every command. Limit joins, searches and submissions. Keep room identifiers separate from authorization. Redact hidden choices and credentials from telemetry. Authentication, retention and hosting choices remain open.

## Music boundary

Start with search and lookup by provider plus track ID. Return only permitted display fields and capabilities, such as attribution, outbound link, artwork or preview availability. Use a server-issued card reference for gameplay. Keep provider IDs scoped to their catalog. Cross-provider equivalence is unresolved.

A provider may lack genres, previews or artwork. Expose those limits explicitly. Never derive eligibility from a client-supplied tag. Handle throttling, withdrawn tracks and temporary failures without silently changing a committed card. Decide the round policy before live integration.

For each provider, document the terms source, review date, applicable territories, multiplayer use, attribution, linking, playback, caching, retention and deletion obligations. Verify permission before enabling each capability. Apply the same restrictions to database snapshots, logs and service workers. Default to synthetic data where permission is unclear.

## Web and PWA

- Use Server Components for static content and narrow client components for the live table. Load independent data concurrently and defer optional playback code.
- TanStack Query owns HTTP search and lookup state. Zustand holds ephemeral UI choices and the latest server view. Maintain one live subscription per room and clear player-specific state on identity change.
- Plan a manifest, icons, HTTPS, service worker and standalone layout. Cache versioned public assets only by default. Keep private responses and provider content out of offline storage.
- Show connection loss and pause live actions until resynchronized. Avoid activating a disruptive update mid-round. Test launch, refresh, update and reconnect on target devices.

See [Rules](GAME_RULES.md), [Decisions](DECISIONS.md) and [Roadmap](ROADMAP.md) for unresolved policies and verification.
