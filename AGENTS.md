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

## Forms

Follow the bot creation flow in `db/schema.ts`, `action/bot.ts`, `components/bot-dialog.tsx`, and `app/page.tsx`. Use the shadcn skill for UI, the Neon skill for database work, and the Clerk skill for authentication.

### Shared validation

- For create forms, derive the Zod schema from the Drizzle table in `db/schema.ts` using `createInsertSchema` from `drizzle-zod`. Use `.pick()` to allow only user-editable fields.
- Trim text before checking required values. Reject whitespace-only input with a field-specific message. Define how blank optional values map to the database.
- Export the form type with `z.infer<typeof schema>`. Share the schema between the form and the server action. Keep database connections and server-only imports out of shared validation code.

### Form components

- Keep the page a Server Component. Put interactive forms in client components under `components/`. For dialogs, compose the trigger, header, title, description, and footer from `components/ui/dialog.tsx`. Use the Base UI `render` prop for custom triggers and close buttons.
- Use React Hook Form with `useForm`, explicit `defaultValues`, `zodResolver` from `@hookform/resolvers/zod`, and `<form onSubmit={handleSubmit(submit)}>`. Use `register` for standard inputs and `Controller` for controlled widgets.
- Compose existing shadcn controls with `FieldGroup`, `Field`, `FieldLabel`, and `FieldError`. Match each label's `htmlFor` to the control's `id`. Set `data-invalid` on the field and `aria-invalid` on the control.
- Reset create forms when the dialog opens. Use `setValue` for presets and `useWatch` for live previews. Give non-submit buttons `type="button"` so actions like Shuffle preserve the rest of the form.

### Submission and persistence

- Put mutations in `action/<resource>.ts` with `"use server"`. Authenticate inside each protected action with Clerk's `auth()`, even when the page is protected. Derive ownership from the session and generate new record IDs on the server.
- Call `safeParse` on the submitted input. Write only validated fields and server-controlled values through Drizzle using `db` from `@/db`. Scope updates and deletes to the authenticated owner. Revalidate affected paths after a successful write.
- Await the action in the submit handler. Use `isSubmitting` to show progress, prevent duplicate submissions, and block dialog dismissal while saving.
- Keep entered values on failure. Show field errors inline and form-wide errors with `setError("root", ...)` and `FieldError`. Close the dialog and show a Sonner success toast only after the write succeeds.

## Git
-Never create branches,  worktree, or commits automatically. Only do so when the user explicitly asks for that specific action in the current request
-Leave changes uncommitted in the working tree on the current branch and let the user decide when and how to commit


## DiceBear

Use DiceBear 11. Documentation: https://www.dicebear.com/llms.txt

There are seven native cores with identical output, not one library with
wrappers. Use the one matching this project's language. Do not reach for the
JavaScript core when the project is written in something else:

    JavaScript  @dicebear/core + @dicebear/styles
    PHP         dicebear/core + dicebear/styles
    Python      dicebear-core + dicebear-styles
    Rust        dicebear-core + dicebear-styles
    Go          github.com/dicebear/dicebear-go/v11 + github.com/dicebear/styles/v11
    Dart        dicebear_core + dicebear_styles
    C#          DiceBear.Core + DiceBear.Styles

Every style page carries a loading snippet for all seven, for example
https://www.dicebear.com/styles/lorelei/index.md

HTTP API: https://api.dicebear.com/11.x/<style>/svg?seed=<seed> The seed is a
query parameter, not a path segment. Options are query parameters too; array
values are separated by commas.

Options named after a component end in Variant: eyesVariant, not eyes. This
holds in all seven cores and in the HTTP API. Look up the options of a style at
https://api.dicebear.com/11.x/<style>/options.json

Write these forms, not the ones on the left. The left column is pre-10 and the
API does not reject it, so an outdated call runs and silently does the wrong
thing:

    avatars.dicebear.com/api/<style>/<seed>.svg  ->  api.dicebear.com/11.x/<style>/svg?seed=<seed>
    api.dicebear.com/9.x/<style>/svg             ->  api.dicebear.com/11.x/<style>/svg
    npm install @dicebear/collection             ->  npm install @dicebear/styles
    npm install @dicebear/lorelei                ->  npm install @dicebear/styles
    createAvatar(lorelei, { seed })              ->  new Avatar(new Style(definition), { seed })
    { eyes: ['variant01'] }                      ->  { eyesVariant: ['variant01'] }
    ?radius=50                                   ->  ?borderRadius=50

Only JavaScript and the HTTP API have a pre-10 form. The other six cores were
released in 2026 and never had one, so any older-looking PHP, Python, Rust, Go,
Dart or C# API attributed to DiceBear is invented rather than outdated.

## Railway deployments

Railway production uses a separate Trigger.dev production key. Preserve the deployed `TRIGGER_SECRET_KEY` when syncing environment variables. Never copy the development key from `.env.local` to Railway. If the production key is missing, request it securely.

<!-- TRIGGER.DEV SKILLS START -->
## Trigger.dev agent skills

This project has Trigger.dev agent skills installed in `.agents/skills/`. Before writing or changing Trigger.dev code (background tasks, scheduled tasks, realtime, or chat.agent AI agents), load the most relevant skill: `trigger-getting-started`, `trigger-cost-savings`, `trigger-chat-agent-advanced`, `trigger-authoring-tasks`, `trigger-authoring-chat-agent`, `trigger-realtime-and-frontend`.
<!-- TRIGGER.DEV SKILLS END -->
