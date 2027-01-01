# Developing ANTAKSHRY

**Current state** — Documentation only. There is no application, package manifest, lockfile, database configuration or runnable test suite. Git is initialized. The workspace contains project documentation.

Start with [Agent instructions](AGENTS.md), [Product](docs/PRODUCT.md), [Game rules](docs/GAME_RULES.md), [Architecture](docs/ARCHITECTURE.md), [Design system](docs/DESIGN_SYSTEM.md), [Decisions](docs/DECISIONS.md) and the [Roadmap](docs/ROADMAP.md).

## Phase 2 handoff

Read the [state machine](docs/GAME_STATE_MACHINE.md), [worked matches](docs/MATCH_EXAMPLES.md), [protocol](docs/MULTIPLAYER_PROTOCOL.md) and [edge cases](docs/EDGE_CASES.md) together. The examples are future test fixtures. Confirm exception policies before encoding them as requirements.

Use a $0 local setup for development and initial testing. No paid subscriptions or infrastructure, live catalog credentials, Redis or hosted database required. Start two isolated guest sessions against one local process. Test with fictional tracks and clearly labeled simulated listening or authorized clips. Process restart discards rooms and receipts.

## Local baseline

Observed on Windows with PowerShell 5.1. These are observations, not version pins.

| Tool | Observed |
|---|---|
| Node.js | 24.14.0 |
| npm | 11.9.0 |
| Git | 2.44.0.windows.1 |
| Corepack | 0.34.6 |
| pnpm | Unavailable on PATH |
| Playwright | CLI and project packages absent. No default browser cache found. |

Read-only PowerShell checks for a future session

```powershell
node --version
npm.cmd --version
git --version
corepack.cmd --version
Get-Command pnpm, playwright -ErrorAction SilentlyContinue
Get-ChildItem -Force
```

A project-local Playwright installation can be available without a global command. Verify it through the workspace package manager after setup.

## First implementation session

1. Recheck the workspace and applicable instructions. Confirm version choices under D12 and check the Git working tree.
2. Once authorized, configure pnpm, workspace packages, strict type checking and a single lockfile. Record actual setup, run, build and test commands here as scripts become available.
3. Start with fictional catalog data and local test identities. Document required environment variable names and ownership when integrations are selected. Keep secrets out of tracked files, client bundles and test captures.
4. Configure Vitest for the engine and service tests. Add Playwright and the target browsers for end-to-end checks. Keep local and CI versions aligned.
5. Defer persistence until required. Then use an isolated development database for migrations and integration tests. Review generated SQL and access policies before applying changes. Keep development and production resources separate.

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
