"use server"

import { auth } from "@clerk/nextjs/server"
import { and, eq, inArray, notInArray } from "drizzle-orm"
import { nanoid } from "nanoid"
import { revalidatePath } from "next/cache"
import { redirect, RedirectType } from "next/navigation"

import { db } from "@/db"
import {
  bots,
  chatMembers,
  chats,
  insertGroupChatSchema,
  type GroupChatInput,
} from "@/db/schema"

async function validateGroup(userId: string, input: GroupChatInput) {
  const result = insertGroupChatSchema.safeParse(input)
  if (!result.success) return { error: result.error.issues[0].message }

  const { name, botIds } = result.data
  const owned = await db
    .select({ id: bots.id })
    .from(bots)
    .where(and(eq(bots.userId, userId), inArray(bots.id, botIds)))
  if (owned.length !== botIds.length)
    return { error: "One or more bots are unavailable." }
  return { name, botIds }
}

export async function createGroupChat(input: GroupChatInput) {
  const { userId } = await auth()
  if (!userId) return { error: "Sign in to create a group chat." }
  const group = await validateGroup(userId, input)
  if ("error" in group) return { error: group.error }
  const { name, botIds } = group

  const chatId = nanoid()
  await db.batch([
    db.insert(chats).values({ id: chatId, userId, kind: "group", name }),
    db.insert(chatMembers).values(botIds.map((botId) => ({ chatId, botId }))),
  ])
  revalidatePath("/(dashboard)", "layout")
  return { chatId, error: null }
}

function ownedGroup(userId: string, chatId: string) {
  return and(
    eq(chats.id, chatId),
    eq(chats.userId, userId),
    eq(chats.kind, "group")
  )
}

export async function updateGroupChat(chatId: string, input: GroupChatInput) {
  const { userId } = await auth()
  if (!userId) return { error: "Sign in to edit a group chat." }
  if (typeof chatId !== "string" || !chatId)
    return { error: "Group not found." }
  const group = await validateGroup(userId, input)
  if ("error" in group) return { error: group.error }
  const { name, botIds } = group
  const scope = ownedGroup(userId, chatId)
  const [chat] = await db.select({ id: chats.id }).from(chats).where(scope)
  if (!chat) return { error: "Group not found." }

  await db.batch([
    db.update(chats).set({ name }).where(scope),
    db
      .delete(chatMembers)
      .where(
        and(
          eq(chatMembers.chatId, chat.id),
          notInArray(chatMembers.botId, botIds)
        )
      ),
    db
      .insert(chatMembers)
      .values(botIds.map((botId) => ({ chatId: chat.id, botId })))
      .onConflictDoNothing(),
  ])
  revalidatePath("/(dashboard)", "layout")
  return { error: null }
}

export async function deleteGroupChat(chatId: string) {
  const { userId } = await auth()
  if (!userId) return { error: "Sign in to delete a group chat." }
  if (typeof chatId !== "string" || !chatId)
    return { error: "Group not found." }
  try {
    const [deleted] = await db
      .delete(chats)
      .where(ownedGroup(userId, chatId))
      .returning({ id: chats.id })
    if (!deleted) return { error: "Group not found." }
  } catch {
    return { error: "Couldn't delete the group chat. Please try again." }
  }
  revalidatePath("/(dashboard)", "layout")
  redirect("/", RedirectType.replace)
}
