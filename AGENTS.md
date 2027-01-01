# Working on ANTAKSHRY

Read [Product](docs/PRODUCT.md) and [Decisions](docs/DECISIONS.md) first. Follow applicable nested instructions and preserve unrelated work. Check [Development](DEVELOPMENT.md) for the current setup. The initial deliverable is documentation only. Begin implementation when requested.

## Before changing behavior

- Consult [Game rules](docs/GAME_RULES.md) for player actions and visibility, [Architecture](docs/ARCHITECTURE.md) for ownership, and [Design system](docs/DESIGN_SYSTEM.md) for UI. Use the [Roadmap](docs/ROADMAP.md) to identify the smallest useful slice.
- Distinguish confirmed rules from proposals. Record unresolved choices in Decisions. Ask for a product decision when it affects the requested behavior. Continue independent work.
- Keep rules, decisions and tests in sync. Explain the reason for a new boundary or dependency. Prefer a direct function or a local component until reuse or isolation justifies more structure.

## Engineering rules

- Use strict TypeScript, explicit domain terms and Zod validation at untrusted boundaries. Keep transport, database and provider types outside the game engine.
- The server decides eligibility, timing, randomness, results and visibility. Never trust client identity claims or computed scores. Authorize each action, including reconnects. Test retries and simultaneous actions.
- Build each player's response from allowed fields. Never send hidden values for the UI to conceal. Keep secrets, votes and unrevealed answers out of logs, analytics and shared caches.
- Keep screens mobile-first. Compose accessible controls, support keyboards and reduced motion, and check real device layouts. Limit client JavaScript and duplicated state.
- Verify provider permissions before using metadata, artwork or audio. Use synthetic fixtures while rights are unknown. Keep credentials server-side.
- Test changed behavior at its owning layer. Report checks run, gaps and remaining risks. Never claim a check passed if its tooling was unavailable.

## Skill selection

Read the relevant SKILL.md before using a skill. Use the session catalog for locations. Development skills normally live under `~/.agents/skills/<name>/SKILL.md`. Apply only the parts relevant to the task.

| Skill | When to use |
|---|---|
| frontend-design | Plan or materially change a screen, interaction or visual identity. |
| vercel-react-best-practices | Write or review Next.js routes, React rendering, data fetching and bundle performance. |
| vercel-composition-patterns | Design shared UI APIs or simplify components with many conditional props. |
| web-design-guidelines | Audit implemented screens for usability, keyboard access, focus and visual accessibility. |
| supabase-postgres-best-practices | Before schema, Drizzle migrations, SQL, indexes, RLS, database tests or performance work. |
| thermo-nuclear-code-quality-review | Review substantial changes for maintainability, sprawling conditionals and weak module boundaries. |
| deslop | Clean up generated changes before handoff. Preserve intentional checks and meaningful comments. |
| improve-codebase-architecture | On explicit request, examine an existing codebase for structural improvements. Installed with automatic invocation disabled. |
| find-skills / skill-installer | Locate missing skills or install them when requested. |
| imagegen | Create original visual assets when requested. Keep provider artwork subject to its own terms. |

Playwright is planned test tooling. The initial audit found no Playwright skill. Use project tests directly once available. A missing skill does not prevent ordinary testing.
