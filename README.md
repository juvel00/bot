# Next.js template

This is a Next.js template with shadcn/ui.

## Clerk authentication

The home page requires a Clerk session. Signed-out visitors are redirected to
`/sign-in` and can create an account at `/sign-up`. The profile menu on the
home page provides account settings and sign-out.

For a fresh checkout, run `npm ci`, copy `.env.example` to `.env.local`, and
fill in both development keys from your Clerk dashboard. Run `npm run dev`
and open [localhost:3000](http://localhost:3000).

On Railway, configure the six Clerk variables from `.env.example` on the app service.
Keep `CLERK_SECRET_KEY` server-side. Before a public launch, use a matching pair
of Clerk production keys and rebuild so Next.js includes the new publishable
key in the browser bundle.

New pages, Route Handlers, and Server Actions are public by default. Call
`await auth.protect()` from `@clerk/nextjs/server` before accessing private data.

## Neon and Drizzle ORM

Set both Neon URLs in `.env.local` for the same database and branch.
Use the pooled connection string for `DATABASE_URL` and the direct connection
string for `DATABASE_URL_UNPOOLED`. Keep both private. On Railway, the app
needs only `DATABASE_URL` for queries. Supply the direct URL wherever you run
`npm run db:push`.

Import `{ db }` from `@/db` in server-side code. Check the Clerk session
before reading private data and scope queries to the authenticated user.

1. Update the table definitions in `db/schema.ts`.
2. Confirm the target Neon branch.
3. Run `npm run db:push` and review any prompts before confirming changes.

Run `npm run db:studio` to browse the configured database. Builds do not
push schema changes automatically.

## Adding components

To add components to your app, run the following command:

```bash
npx shadcn@latest add button
```

This will place the ui components in the `components` directory.

## Using components

To use the components in your app, import them as follows:

```tsx
import { Button } from "@/components/ui/button";
```
