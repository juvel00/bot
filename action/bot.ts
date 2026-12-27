"use server"

import { auth } from "@clerk/nextjs/server"
import { and, eq, inArray } from "drizzle-orm"
import { nanoid } from "nanoid"
import { refresh, revalidatePath } from "next/cache"
import { redirect, RedirectType } from "next/navigation"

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
  refresh()
  return { error: null }
}

export async function updateBot(botId: string, input: BotInput) {
  const { userId } = await auth()
  if (!userId) return { error: "Sign in to edit a bot." }
  if (typeof botId !== "string" || !botId) return { error: "Bot not found." }

  const result = insertBotSchema.safeParse(input)
  if (!result.success) return { error: result.error.issues[0].message }

  const [updated] = await db
    .update(bots)
    .set({
      ...result.data,
      instructions: result.data.instructions || null,
    })
    .where(and(eq(bots.id, botId), eq(bots.userId, userId)))
    .returning({ id: bots.id })

  if (!updated) return { error: "Bot not found." }

  revalidatePath("/(dashboard)", "layout")
  return { error: null }
}

export async function deleteBot(botId: string) {
  const { userId } = await auth()
  if (!userId) return { error: "Sign in to delete a bot." }
  if (typeof botId !== "string" || !botId) return { error: "Bot not found." }

  const ownedBot = and(eq(bots.id, botId), eq(bots.userId, userId))
  const memberships = db
    .select({ chatId: chatMembers.chatId })
    .from(chatMembers)
    .innerJoin(bots, eq(chatMembers.botId, bots.id))
    .where(ownedBot)

  try {
    const [, [deleted]] = await db.batch([
      db
        .delete(chats)
        .where(
          and(
            eq(chats.userId, userId),
            eq(chats.kind, "direct"),
            inArray(chats.id, memberships)
          )
        ),
      db.delete(bots).where(ownedBot).returning({ id: bots.id }),
    ])
    if (!deleted) return { error: "Bot not found." }
  } catch {
    return { error: "Couldn't delete the bot. Please try again." }
  }

  revalidatePath("/(dashboard)", "layout")
  redirect("/", RedirectType.replace)
}
