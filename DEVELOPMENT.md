# Developing ANTAKSHRY

## Play locally

Use Node 24.14 or newer in this workspace. The single server serves the exported Next.js App Router UI and the multiplayer channel on port 3000. Open http://localhost:3000 after the listening message. Keep the terminal open.

**This checkout** already has locally extracted packages and a built app. To start that build in PowerShell, use `node apps/server/start.mjs`. To rebuild and start, use `npm.cmd run dev`. No secrets, hosted infrastructure, database or external music API are needed. Stop with Ctrl+C. Rooms disappear on restart.

**Fresh installs with registry access** can use the declared pnpm workspace. The pinned pnpm binary and some packages were unavailable to the original offline runner. No pnpm lockfile has been generated. Validate the full installation before relying on that transport.

```powershell
corepack.cmd pnpm install
corepack.cmd pnpm dev
```

When pnpm is on PATH the commands below work without the Corepack prefix. Workspace packages share the root dependency declarations. Dev builds the export before listening. Restart after source changes. There is no hot reload.

| Command | Purpose |
|---|---|
| pnpm dev | Build and serve client and multiplayer in one process |
| pnpm build | Regenerate apps/web/out with Next.js and webpack |
| pnpm typecheck | Strict TypeScript checks |
| pnpm lint | ESLint source and tests |
| pnpm test | Vitest with globals, or Node test runner when Vitest is absent |
| pnpm test:e2e | Run Playwright against a built export and temporary server on port 3439 |

### Two sessions

Use separate browser profiles or a normal and a private window. Two tabs in the same profile share a seat token. Give each guest a nickname. On the first choose Play a Friend → Taste Duel → 3 rounds → Create Room. On the second choose Join Room and enter the code. Both ready up. The host starts. Select different tracks, tap Lock selection or throw upward, play both samples and confirm listening. Pick a favorite and predict the other vote. Continue after each result. Try saving an opponent song and rematching.

For one phone choose Pass & Play. Hand over the phone at the privacy screens. Both players share the listening step and the same phase timer. The device owner's library holds the match.

### Two phones on the same trusted Wi-Fi

Use the LAN URL printed at startup on both phones, for example http://192.168.86.19:3000. Check the actual IPv4 address with `ipconfig` if a VPN changes it. Avoid guest isolation. If prompted, allow Node on private networks only. Use the room code or invitation QR. A localhost link on a phone points to the phone itself. LAN HTTP is unencrypted. Never expose this development server to the public internet.

### Install and offline checks

The manifest includes 192, 512 and maskable icons. For phone installation test from an HTTPS origin with a certificate trusted by the device. A plain LAN IP over HTTP supports gameplay but generally lacks secure-context features. Localhost on the same device is suitable for desktop service-worker tests.

- Android Chrome → menu → Install app or Add to Home screen.
- iOS Safari → Share → Add to Home Screen → Open as Web App when offered.
- Launch from the icon and check standalone layout, safe areas, audio after a tap and reconnect after backgrounding. Revisit once with the worker active, then disable connectivity and refresh. Expect the offline page. Only public shell assets enter the cache. Resume online to play.

### Automated verification

Build before browser checks. Use `pnpm exec playwright-core install chromium` on a new machine or set `$env:BROWSER_CHANNEL='msedge'` for installed Edge. Run the normal browser test with no TEST_ISOLATED setting for actual TCP. The restricted Windows runner denies even loopback connections. Its alternative sets `$env:TEST_ISOLATED='1'`. Playwright forwards requests and WebSocket frames to the real HTTP and ws server on an operating system pipe. This exercises browser contexts, the compiled export, serialization, server authority and reconnect without a TCP or physical phone test. Screenshots go to test-results. The harness blocks service workers to isolate gameplay.

The local run uses npm scripts, cached packages and Playwright Core bundled with VS Code. Fastify, Socket.IO and Vitest require a full registry install. The fallback uses Node HTTP, ws and node:test. Local React state covers UI and catalog search for now. Zustand and TanStack Query are declared for future state sharing and remote search.

## Project references

Start with [Agent instructions](AGENTS.md), [Product](docs/PRODUCT.md), [Game rules](docs/GAME_RULES.md), [Architecture](docs/ARCHITECTURE.md), [Design system](docs/DESIGN_SYSTEM.md), [Decisions](docs/DECISIONS.md) and the [Roadmap](docs/ROADMAP.md).

## Verification by change

| Change | Evidence to provide |
|---|---|
| Game rules | Deterministic Vitest examples for accepted and rejected moves, visibility and resolution. |
| Server or database | Integration tests for access, concurrent writes, retry receipts, transaction failure and recovery. |
| Provider | Synthetic contract fixtures, capability fallbacks and documented usage permissions. |
| UI | Narrow and wide layouts, keyboard and screen reader checks, reduced motion and loading or error states. |
| Multiplayer | Separate Playwright browser contexts, reconnect during a private choice and assertions on received payloads as well as visible UI. |
| PWA | Real-device installation, standalone launch, update behavior and cache inspection after logout. |

Before handoff, run available formatting, lint, type, test and production build checks appropriate to the change. Review the diff for unrelated edits, generated noise and private data. For documentation-only changes, check relative links and consistency of decisions, examples and status.

## Phase 3 verification record

The final local npm runs passed lint, strict typecheck, six Node tests, the Next.js production build and the isolated Playwright suite. Two independent Edge contexts completed a three-round Taste Duel at 6–0 with reconnect, refresh, saves and rematch. Pass & Play covered a tied Taste Duel round plus three rounds of each additional mode. Screenshots were inspected at 320, 360, 390, 430 and 1440 CSS pixels. Browser checks observed playback progress and controls. Audibility on real hardware, TCP delivery, service-worker installation, the Fastify adapter and fresh pnpm installation remain unverified.

## Phase 4 music verification

The [quick start](README.md) describes the picker. Live sources need outbound HTTPS from the local server. No new environment credentials, install steps or accounts are needed. The existing workspace runs with Corepack. Keep the server local.

Run `corepack.cmd pnpm build` before browser tests. The default test starts a separate server with deterministic upstream data, including generated WAV bytes. Use these PowerShell commands with installed Edge.

```powershell
$env:BROWSER_CHANNEL = 'msedge'
corepack.cmd pnpm test:e2e
node tests/catalog-smoke.mjs "Frank Ocean" "Sajjan Raj Vaidya"
$env:LIVE_MUSIC = '1'
try { corepack.cmd pnpm test:e2e } finally { Remove-Item Env:LIVE_MUSIC }
```

The opt-in run needs two distinct playable Commons results for `music`. It checks live previews, locks, reveal order and listening in round one, then uses demos to exercise completion, saved discoveries and rematch. The deterministic run also covers shared-device modes. Network availability, provider changes and codecs can affect the live check. See [coverage and licensing](docs/MUSIC_PROVIDERS.md).
