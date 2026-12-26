"use server"

import { auth } from "@clerk/nextjs/server"
import { nanoid } from "nanoid"
import { revalidatePath } from "next/cache"

import { db } from "@/db"
import {
  bots,
  chatMembers,
  chats,
  insertBotSchema,
  type BotInput,
} from "@/db/schema"

export async function createBot(input: BotInput) {
  const { userId } = await auth()
  if (!userId) return { error: "Sign in to create a bot." }

  const result = insertBotSchema.safeParse(input)
  if (!result.success) return { error: result.error.issues[0].message }

  const botId = nanoid()
  const chatId = nanoid()
  await db.batch([
    db.insert(bots).values({
      ...result.data,
      instructions: result.data.instructions || null,
      id: botId,
      userId,
    }),
    db.insert(chats).values({ id: chatId, userId }),
    db.insert(chatMembers).values({ chatId, botId }),
  ])
  revalidatePath("/")
  return { error: null }
}
