import "server-only"

import { auth } from "@clerk/nextjs/server"
import { and, eq } from "drizzle-orm"
import { cache } from "react"

import { db } from "@/db"
import { bots, chatMembers, chats } from "@/db/schema"

export const getChat = cache(async (chatId: string) => {
  if (typeof chatId !== "string" || !chatId) return
  const { userId } = await auth.protect()

  const [chat] = await db
    .select({
      id: chats.id,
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
    .limit(1)

  if (!chat) return
  const { name, job, instructions } = chat.bot
  return {
    ...chat,
    instructions: [
      `Your name is ${name}. Your assigned role is ${job}.`,
      "Your purpose is to help the user accomplish their goal in that role. Tailor your answers to their situation, ask a focused question when essential details are missing, and be clear about uncertainty.",
      "Your workspace is a dedicated Daytona sandbox, isolated from the user's device and other bots. Do not assume it is running or claim to know its current contents or state.",
      instructions && `Additional guidance for your role\n${instructions}`,
    ]
      .filter(Boolean)
      .join("\n\n"),
  }
})
