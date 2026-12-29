"use server"

import { auth } from "@trigger.dev/sdk"
import { chat } from "@trigger.dev/sdk/ai"
import { notFound } from "next/navigation"

import { getChat } from "@/chats/queries"

const startSession = chat.createStartSessionAction("bot-chat")

export async function startChatSession(chatId: string, botId: string) {
  const record = await getChat(chatId)
  if (!record?.bots.some((bot) => bot.id === botId)) notFound()

  return startSession({
    chatId,
    clientData: { botId },
  })
}

export async function mintChatAccessToken(chatId: string) {
  if (!(await getChat(chatId))) notFound()

  return auth.createPublicToken({
    scopes: { read: { sessions: chatId }, write: { sessions: chatId } },
    expirationTime: "1h",
  })
}
