import { UserButton } from "@clerk/nextjs"
import { auth } from "@clerk/nextjs/server"

export default async function Page() {
  await auth.protect()

  return (
    <main className="mx-auto flex min-h-svh max-w-3xl flex-col gap-6 p-6">
      <header className="flex items-center justify-between gap-4 border-b pb-4">
        <h1 className="text-lg font-semibold">Your workspace</h1>
        <UserButton />
      </header>
      <p className="text-sm text-muted-foreground">
        Press <kbd className="rounded border px-1.5 py-0.5">D</kbd> to toggle
        dark mode.
      </p>
    </main>
  )
}
