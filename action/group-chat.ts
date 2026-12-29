"use server"

import { auth } from "@clerk/nextjs/server"
import { and, eq, inArray } from "drizzle-orm"
import { nanoid } from "nanoid"
import { revalidatePath } from "next/cache"

import { db } from "@/db"
import {
  bots,
  chatMembers,
  chats,
  insertGroupChatSchema,
  type GroupChatInput,
} from "@/db/schema"

export async function createGroupChat(input: GroupChatInput) {
  const { userId } = await auth()
  if (!userId) return { error: "Sign in to create a group chat." }
  const result = insertGroupChatSchema.safeParse(input)
  if (!result.success) return { error: result.error.issues[0].message }

  const { name, botIds } = result.data
  const owned = await db
    .select({ id: bots.id })
    .from(bots)
    .where(and(eq(bots.userId, userId), inArray(bots.id, botIds)))
  if (owned.length !== botIds.length)
    return { error: "One or more bots are unavailable." }

  const chatId = nanoid()
  await db.batch([
    db.insert(chats).values({ id: chatId, userId, kind: "group", name }),
    db.insert(chatMembers).values(botIds.map((botId) => ({ chatId, botId }))),
  ])
  revalidatePath("/(dashboard)", "layout")
  return { chatId, error: null }
}
