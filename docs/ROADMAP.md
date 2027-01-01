# Implementation roadmap

Phase 3 implementation is underway. The local prototype covers the four modes with synthetic music, real-time rooms, Pass & Play, collections and the PWA shell. Remaining release gates include registry-backed toolchain verification, physical device testing, hosting and music rights. See [Development](../DEVELOPMENT.md) for current status. The stages below retain the original implementation sequence. Decision IDs refer to [Decisions](DECISIONS.md). No launch date or effort estimate is assumed.

## 0 · Product and risk review

The [worked matches](MATCH_EXAMPLES.md), [state machine](GAME_STATE_MACHINE.md), [protocol](MULTIPLAYER_PROTOCOL.md) and [edge cases](EDGE_CASES.md) are documented. Review remaining D1–D4 proposals before implementing affected behavior. Begin provider feasibility research early under D5. Review privacy needs under D9 before collecting real data.

**Exit** — A worked round explains each player's view and outcome, including a tie and a disconnect. The team knows which provider capabilities still require approval.

## 1 · Workspace and phone layout

After implementation is authorized, resolve D12, pin tools and establish strict TypeScript, pnpm workspace boundaries and CI. Build the smallest phone layout with synthetic cards. Define target devices under D10. Start manifest and standalone launch checks.

**Exit** — A clean checkout can run documented checks. A keyboard and a narrow touchscreen can select a fictional song. No real provider credentials are needed.

## 2 · Independent engine

Implement approved Taste Duel transitions and per-player projections. Use explicit time and deterministic choices. Add Vitest examples for normal play, invalid moves, ties, late input and hidden information.

**Exit** — Replay the worked example without a browser, database or socket. Each player sees only permitted fields at every step.

## 3 · First multiplayer round

Connect Fastify and Socket.IO to the engine. Add verified sessions, room membership, serialized in-memory room updates and retry handling. Connect the mobile UI to a mock catalog with no Redis or paid infrastructure. Test separate players in isolated Playwright contexts.

**Exit** — Players can complete a round, lose an acknowledgement, reconnect and see consistent results. Concurrent moves and unauthorized requests cannot duplicate awards or leak private choices.

## 4 · Provider integration

Complete D5 and D9. Review permissions for each intended use. Only if explicitly permitted and within budget, add one approved adapter alongside the synthetic implementation. Exercise search, lookup, attribution, missing capabilities, rate limits and withdrawn tracks.

**Exit** — Both adapters pass shared contract checks. Switching catalogs requires no engine changes. Unsupported features stay disabled. If approval is pending, continue mode development on fixtures. Verify permitted saves, mixtapes and score-independent reactions.

## 5 · Complete the launch modes

- **Genre Wars** — Resolve D6. Verify selected and reproducible random genres, invalid submissions and missing genre data.
- **Set the Scene** — Resolve D7. Test prompt visibility and the approved judging flow.
- **Two Truths & a Track** — Resolve D8. Test triple validation, private fake selection, opponent guesses and safe reveals.

**Exit** — Each mode has deterministic rule tests and a multi-client browser journey through its approved outcome.

## 6 · Installation and release readiness

Finish D10–D11. Review the need for durable storage separately before deployment. Test installation, standalone startup, safe updates, poor connectivity, session changes and server recovery. Audit accessibility, provider compliance, data isolation and performance under the agreed load. Rehearse deployment, monitoring and rollback.

**Exit** — Record device and load results against agreed targets. Resolve release-blocking failures and document accepted limitations. Confirm all four modes work with the approved catalog.
