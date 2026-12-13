<!-- BEGIN:nextjs-agent-rules -->

# Next.js

For version-sensitive Next.js behavior, check the matching documentation in `node_modules/next/dist/docs/` or the official docs for the installed version.

<!-- END:nextjs-agent-rules -->

# Repository Guidelines

## Project Structure & Module Organization
- `app/` holds Next.js 16 route groups, layouts, server actions, and MCP entry points; add new surfaces under descriptive segments.
- `components/` contains UI primitives; `hooks/` holds state/effect hooks; shared services, registries, and stores live in `lib/`.
- Platform wiring stays in `configs/`, `drizzle/`, `db/`, and `scripts/`—avoid product logic there.
- Tests go in `__tests__/` for integration suites or colocated `*.test.ts(x)` files; assets belong in `public/`.

## Build, Test, and Development Commands
- `pnpm dev`: run the Next.js dev server (Turbopack).
- `pnpm agent:start`: start multi-agent flows; use `pnpm agent:list` and `pnpm agent:logs <name>` for inspection.
- Use `pnpm lint` and `pnpm format:check` for verification. `pnpm format` rewrites the whole tree.
- `pnpm test`, `pnpm test:run`, `pnpm test:coverage`: run Vitest suites and coverage.
- `pnpm db:generate`, `pnpm db:migrate`, `pnpm db:push`, `pnpm db:init`: Drizzle schema lifecycle.

## Coding Style & Naming Conventions
- TypeScript throughout; use 2-space indentation.
- React components use PascalCase filenames; hooks follow `useThing`; server utilities use `lib/server-*.ts`.
- Drizzle schemas live in `drizzle/schema/*.ts`.
- Reuse existing variant conventions for stateful components.
- 尽量不使用类型断言，确保类型安全。

## Testing Guidelines
- Testing stack: Vitest + Testing Library; setup in `vitest.setup.ts`.
- Name tests `*.test.ts` / `*.test.tsx`; integration suites under `__tests__/`.
- Run `pnpm test:run <affected-test-file>`, for example `pnpm test:run __tests__/proxy.test.ts` for proxy behavior.
- 改动完成后尽量运行 `pnpm lint` 或 `npx tsc --noEmit`，确保没有类型错误。

## Commit & Pull Request Guidelines
- Use conventional commits (e.g., `feat:`, `fix:`, `chore(release): 1.14.0 [skip ci]`), include scope for automation/DB changes.
- PRs should include business context, testing output, agent or DB impacts, and doc updates when behavior or commands change.

## Security & Configuration
- Keep secrets in `.env.local` or remote stores; do not commit credentials.
- Validate MCP changes with `pnpm test:mcp-connection` before shipping.

## Vercel AI SDK

Apply [ai-sdk](.agents/skills/ai-sdk/SKILL.md) to work on the Vercel AI SDK. Resolve the package that imports `ai` and check its installed version, documentation, types and source. If local documentation is unavailable, use the matching official version.

Preserve the existing provider, authentication, gateway, model ID and agent loop unless the task calls for changing them. The skill’s setup, model selection, DevTools and migration advice applies only to the corresponding requested work. Questions and reviews require no installs, network model discovery, credentials or dependency edits. Verify provider changes at the final request and run the affected package checks.

<!-- gitnexus:start -->

## GitNexus

Resolve the repository by checkout path before relying on the index (expected name `agent-computer-user`). Confirm the worktree, target commit and freshness. For public contracts, cross-module refactors and critical state changes, inspect affected callers and execution paths. Use `context` or `impact` when the graph adds evidence. Local edits that preserve contracts need no per-symbol graph pass.

- Warn about HIGH or CRITICAL before editing. Check direct callers against actual contracts. Resolve UNKNOWN, missing, partial or truncated results using current source and focused tests. An empty result cannot establish safety.
- For renames, prefer a semantic preview and verify references afterward. Before committing, inspect the actual diff and relevant checks. Use `detect_changes` where useful, with the correct worktree and verified PR merge-base.
- Continue from source if the graph is stale or missing. A read-only review does not authorize reindexing or installing tools. For an authorized refresh use the existing runner or installed CLI with `analyze --index-only` to preserve project guidance.
<!-- gitnexus:end -->
