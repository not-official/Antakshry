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

## AUTOMATED GIT WORKFLOW

The user grants standing authorization for routine `git add`, `git commit` and `git push` operations on completed, verified work in this repository. Proceed without asking again unless the execution environment requires approval.

### Identity and history

- Use the user's configured Git author name and email and existing GitHub authentication. Never change identity, invent authors or backdate commits.
- Preserve the original MVP commit, repository history and all user work, including staged and unstaged changes.

### Commit frequency and messages

- Commit each independent, working change as soon as it is verified. This includes features, individual game modes, UI components, significant visual improvements, fixes, architecture, refactoring, performance, database work, tests, documentation and configuration.
- Break large features into independently functional, verifiable milestones. Keep unrelated work separate. Never wait until session end to batch milestones, create empty commits or split trivial changes to inflate commit counts.
- Use Conventional Commits in the form `type(scope): description`. Choose `feat`, `fix`, `refactor`, `style`, `perf`, `test`, `docs`, `chore`, `build` or `ci`. Keep descriptions concise, lowercase and imperative.

Example messages

- `feat(game): implement genre wars scoring`
- `fix(multiplayer): prevent duplicate player connections`
- `test(game): cover simultaneous card submissions`
- `docs(readme): document local multiplayer setup`

### Before every commit

1. Inspect `git status`, relevant working-tree diffs and any existing staged changes.
2. Stage only the files or hunks belonging to the completed task. Preserve unrelated user changes, including anything already staged. Check the exact commit contents with `git diff --cached` and `git diff --cached --check`.
3. Exclude API keys, secrets, private credentials, local environment files, node_modules, build artifacts, temporary debugging files and unrelated modifications.
4. Run relevant tests and quality checks. Fix introduced issues, rerun affected checks and review the final staged diff. Commit only a coherent, verified change.

### Synchronization and continuity

- After each successful commit, immediately push the current authorized development branch to the same branch on the existing GitHub `origin` for `not-official/Antakshry`. Verify the push destination and branch first. The existing development branch `main` is authorized.
- Never force push, rewrite published history, bypass repository protections, discard user work, automatically resolve conflicting remote changes or push to another repository. Obtain explicit permission before amending commits or deleting branches.
- If a push fails, preserve local commits and report the exact issue without exposing credentials. Continue independent requested work immediately after each milestone.

### End-of-session report

List every commit created with its short hash, message, files changed and GitHub push status. Report tests and quality checks performed, any gaps or failures, and remaining uncommitted changes after a final `git status`.
