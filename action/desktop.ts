"use server"

import { getChat } from "@/chats/queries"
import { ensureDesktop, getBotSandbox, startBotSandbox } from "@/lib/daytona"

export async function connectDesktop(chatId: string) {
  // getChat authenticates with Clerk and checks ownership of both chat and bot.
  const chat = await getChat(chatId)
  if (chat?.kind !== "direct" || !chat.sandboxId) return null

  const sandbox = await startBotSandbox(chat.bot.id, chat.sandboxId)
  await ensureDesktop(sandbox)
  const preview = await sandbox.getSignedPreviewUrl(6080, 60)
  const url = new URL("/websockify", preview.url)
  url.protocol = "wss:"
  return url.toString()
}

export async function keepDesktopAlive(chatId: string) {
  const chat = await getChat(chatId)
  if (chat?.kind !== "direct" || !chat.sandboxId) return false
  const sandbox = await getBotSandbox(chat.bot.id, chat.sandboxId)
  if (sandbox.state !== "started") return false
  await sandbox.refreshActivity()
  return true
}
