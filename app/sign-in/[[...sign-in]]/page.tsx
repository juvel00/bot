import { SignIn } from "@clerk/nextjs"
import { Suspense } from "react"

export default function SignInPage() {
  return (
    <main className="flex min-h-svh items-center justify-center px-4 py-8">
      <Suspense>
        <SignIn />
      </Suspense>
    </main>
  )
}
