<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Development policy

This is a development project. Start every change with a clean slate. Do not maintain backward compatibility. Treat all existing data as disposable and prefer data loss. Never backfill, migrate, or preserve existing rows. Do not spend time keeping old data working.

## Database schema changes

Use only `npm run db:push` (`drizzle-kit push`) to apply schema changes from `db/schema.ts`. Never generate, create, or run database migrations.

## Git
-Never create branches,  worktree, or commits automatically. Only do so when the user explicitly asks for that specific action in the current request
-Leave changes uncommitted in the working tree on the current branch and let the user decide when and how to commit



