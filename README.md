# Next.js template

This is a Next.js template with shadcn/ui.

## Clerk authentication

The home page requires a Clerk session. Signed-out visitors are redirected to
`/sign-in` and can create an account at `/sign-up`. The profile menu on the
home page provides account settings and sign-out.

For a fresh checkout, install dependencies with `npm ci` and set these values
in `.env.local` using the development keys from your Clerk dashboard.

```dotenv
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=
CLERK_SECRET_KEY=
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up
```

Run `npm run dev` and open [localhost:3000](http://localhost:3000).
Keep the secret key server-side. For deployment, set the same variables on
the host with production keys before building.

New pages, Route Handlers, and Server Actions are public by default. Call
`await auth.protect()` from `@clerk/nextjs/server` before accessing private data.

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
