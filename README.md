<p align="center">
  <img src="./public/bot.svg" width="104" height="104" alt="Bot’s DiceBear Gaze avatar">
</p>

# Bot

Build a team of AI assistants and talk to them individually or in a group. Each bot has a name, a role, its own instructions, and a private Linux workspace. Pick who answers each message, or let that bot hand the question to a teammate.

For example, tell a writing assistant in a direct chat that you prefer short summaries. Later, select that assistant in a project group and ask it to summarize a discussion using your saved preference.

## Features

- **Custom bots.** Choose a face, describe a job, and give each bot instructions. Edit the bot by clicking its name in a direct chat.
- **Direct chats.** Ask a bot to work with files, run commands, or use a browser in its Daytona sandbox. Open the desktop panel to follow along or ask for a screenshot.
- **Group chats.** Start a group with at least two bots. Click the group header to rename it, change members, or delete it. Deleting a group keeps the bots and their direct chats.
- **One responder per turn.** The badge on your prompt identifies the bot you chose. The avatar beside the reply identifies who answered. A bot can hand off once per turn without changing your next selection.
- **Per-bot memory.** A bot can save and update facts in `~/MEMORY.md` during direct chats. In groups, it can consult its own notes without opening a desktop. Relevant facts can appear in shared replies, so keep credentials and sensitive information out of memory.

## Tools used

| Layer | Tools | Responsibility |
| --- | --- | --- |
| Web app | Next.js 16, React 19, TypeScript | Pages, server actions, and chat UI |
| Interface | Tailwind CSS, shadcn/ui, AI Elements, DiceBear | Forms, streamed messages, and avatars |
| Authentication | Clerk | Sign-in and session identity |
| Data | Neon Postgres, Drizzle ORM, Zod | Bot profiles, chat membership, and input validation |
| Chat | Trigger.dev, AI SDK, Google Gemini | Session history, streaming, model calls, and tool execution |
| Workspace | Daytona v0, noVNC | Isolated Linux sandboxes and live desktop previews |

## How it works

```mermaid
flowchart TD
    User["Browser"] -->|Sign in| Clerk["Clerk"]
    User -->|Create bots and manage groups| App["Next.js on Railway"]
    App -->|Check ownership and membership| DB[("Neon Postgres")]
    App -->|Create sandbox and MEMORY.md| Sandbox["Per-bot Daytona sandbox"]
    App -->|Authorize chat session| User
    User -->|Prompt and selected bot ID| Agent["Trigger.dev bot-chat agent"]
    Agent -->|Load members and roles| DB
    Agent <-->|Generate a response| Model["Google Gemini"]
    Agent -->|Direct chat| Direct["Computer tools and memory updates"]
    Direct --> Sandbox
    Agent -->|Group chat| Group["Selected bot or one handoff"]
    Group -->|Read responding bot's memory| Sandbox
    Agent -->|Stream reply and responder ID| User
```

The [chat composer](components/chat.tsx) sends the selected bot ID with each turn. The [agent](trigger/chat.ts) verifies membership and loads the bot’s instructions. After a handoff, the receiving bot uses its own role and memory. Trigger.dev stores the conversation, while Postgres stores the chat and its members.

## Getting started

Use Node.js 24 and npm. You’ll need a Clerk application, a Neon database, a Trigger.dev project, a Gemini API key, and a Daytona v0 account.

### 1. Install dependencies

```sh
git clone https://github.com/juvel00/bot.git
cd bot
npm ci
```

Copy [.env.example](.env.example) to `.env.local`. In PowerShell, run `Copy-Item .env.example .env.local`. On macOS or Linux, run `cp .env.example .env.local`.

### 2. Configure development services

| Variable | Value |
| --- | --- |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` | Matching development keys from [Clerk](https://dashboard.clerk.com/). Keep the sign-in and redirect paths from the example. |
| `DATABASE_URL` | Pooled connection string from [Neon](https://console.neon.tech/). |
| `DATABASE_URL_UNPOOLED` | Direct connection string for the same Neon branch, used by Drizzle Kit. |
| `TRIGGER_SECRET_KEY` | Development secret key from your [Trigger.dev project](https://cloud.trigger.dev/). |
| `GOOGLE_GENERATIVE_AI_API_KEY` | [Google AI Studio key](https://aistudio.google.com/apikey) with access to the model in [trigger/chat.ts](trigger/chat.ts). |
| `DAYTONA_API_KEY` | [Daytona v0 API key](https://app.daytona.io/dashboard/keys) with access to create and manage sandboxes. |

Set `project` in [trigger.config.ts](trigger.config.ts) to the reference of the Trigger.dev project that issued your key. Keep `.env.local` out of Git.

### 3. Set up the database

Confirm the target Neon branch, then apply [db/schema.ts](db/schema.ts).

```sh
npm run db:push
```

Review any prompts carefully. This project uses Drizzle push directly. The build does not apply schema changes.

### 4. Start the web app and worker

Run the web app in one terminal.

```sh
npm run dev
```

In a second terminal, sign in to Trigger.dev and start the development worker. Keep both terminals running.

```sh
npx trigger.dev@4.9.10 login
npx trigger.dev@4.9.10 dev --env-file .env.local
```

Open [localhost:3000](http://localhost:3000), sign in, and use **+ → Create new bot**. Create a second bot, choose **Create a groupchat**, then select a recipient in the composer and send a message.

## Deployment

The web app and the chat worker deploy separately. Use the same production database and Daytona account for both.

| Destination | Configuration |
| --- | --- |
| Railway web service | All Clerk variables from the example with matching production keys, `DATABASE_URL`, `DAYTONA_API_KEY`, and the **production** `TRIGGER_SECRET_KEY`. |
| Trigger.dev production environment | `DATABASE_URL`, `DAYTONA_API_KEY`, and `GOOGLE_GENERATIVE_AI_API_KEY`. |
| Schema administration | Set `DATABASE_URL_UNPOOLED` only where you run `npm run db:push`. |

**Keep the production Trigger.dev key separate.** When syncing variables to Railway, preserve its existing `TRIGGER_SECRET_KEY`. Never replace it with the development key from `.env.local`.

1. **Prepare the database.** For a new database or schema change, verify the production branch and run `npm run db:push` against its direct URL.
2. **Check the app.** Run `npm run typecheck`, `npm run lint`, and `npm run build`.
3. **Deploy the worker.** From the project root, run `npx trigger.dev@4.9.10 deploy --prod --skip-sync-env-vars`. Verify the new version in Trigger.dev. Keep the CLI version aligned with the SDK in [package.json](package.json).
4. **Deploy the web app.** Connect the repository’s `main` branch to Railway. Use `npm run build` and `npm start`. Push to `main` to trigger the configured deployment. Rebuild after changing any `NEXT_PUBLIC_*` variable.
5. **Verify the release.** Send a direct message, open the sandbox desktop, then try a group prompt. Check the recipient badge and responding avatar. If replies stall, inspect the corresponding `bot-chat` run in Trigger.dev.

A Railway deployment updates the web app only. Redeploy the worker whenever you change its tasks, tools, or shared code that the worker imports.
