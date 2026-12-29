import "server-only"

import { auth } from "@clerk/nextjs/server"
import { and, desc, eq } from "drizzle-orm"

import { db } from "@/db"
import { bots, chatMembers, chats } from "@/db/schema"

export async function getUserBots() {
  const { userId } = await auth.protect()
  return db
    .select({ id: bots.id, name: bots.name, avatar: bots.avatar })
    .from(bots)
    .where(eq(bots.userId, userId))
    .orderBy(bots.name, bots.id)
}

export async function getUserChats() {
  const { userId } = await auth.protect()
  const rows = await db
    .select({
      id: chats.id,
      kind: chats.kind,
      name: chats.name,
      lastMessagePreview: chats.lastMessagePreview,
      lastMessageAt: chats.lastMessageAt,
      bot: { id: bots.id, name: bots.name, avatar: bots.avatar },
    })
    .from(chats)
    .innerJoin(chatMembers, eq(chatMembers.chatId, chats.id))
    .innerJoin(bots, eq(chatMembers.botId, bots.id))
    .where(and(eq(chats.userId, userId), eq(bots.userId, userId)))
    .orderBy(
      desc(chats.lastMessageAt),
      chats.id,
      chatMembers.joinedAt,
      chatMembers.botId
    )

  return Array.from(Map.groupBy(rows, (row) => row.id).values(), (members) => {
    const { bot, ...chat } = members[0]
    return {
      ...chat,
      name: chat.kind === "group" ? chat.name! : bot.name,
      bots: members.map((member) => member.bot),
    }
  })
}
