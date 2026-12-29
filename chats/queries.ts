import "server-only"

import { auth } from "@clerk/nextjs/server"
import { and, eq } from "drizzle-orm"
import { cache } from "react"

import { db } from "@/db"
import { bots, chatMembers, chats } from "@/db/schema"

export const getChat = cache(async (chatId: string) => {
  if (typeof chatId !== "string" || !chatId) return
  const { userId } = await auth.protect()
  const members = await db
    .select({
      kind: chats.kind,
      name: chats.name,
      sandboxId: bots.sandboxId,
      bot: {
        id: bots.id,
        name: bots.name,
        avatar: bots.avatar,
        job: bots.job,
        instructions: bots.instructions,
      },
    })
    .from(chats)
    .innerJoin(chatMembers, eq(chatMembers.chatId, chats.id))
    .innerJoin(bots, eq(bots.id, chatMembers.botId))
    .where(
      and(
        eq(chats.id, chatId),
        eq(chats.userId, userId),
        eq(bots.userId, userId)
      )
    )
    .orderBy(chatMembers.joinedAt, chatMembers.botId)

  if (!members.length) return
  const { kind, name, bot, sandboxId } = members[0]
  const participants = members.map(({ bot: { id, name, avatar } }) => ({
    id,
    name,
    avatar,
  }))
  if (kind === "group")
    return { id: chatId, kind, name: name!, bots: participants }
  return {
    id: chatId,
    kind,
    name: bot.name,
    bot,
    sandboxId,
    bots: participants,
  }
})
