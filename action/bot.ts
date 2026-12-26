"use server"

import { auth } from "@clerk/nextjs/server"
import { nanoid } from "nanoid"
import { revalidatePath } from "next/cache"

import { db } from "@/db"
import { bots, insertBotSchema, type BotInput } from "@/db/schema"

export async function createBot(input: BotInput) {
  const { userId } = await auth()
  if (!userId) return { error: "Sign in to create a bot." }

  const result = insertBotSchema.safeParse(input)
  if (!result.success) return { error: result.error.issues[0].message }

  await db.insert(bots).values({
    ...result.data,
    instructions: result.data.instructions || null,
    id: nanoid(),
    userId,
  })
  revalidatePath("/")
  return { error: null }
}
